const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const { chat } = require('../controllers/assistantController');
const { ANSWER_MATCH_THRESHOLD } = require('../services/answerMatch');

// Exercise the actual route middleware without opening a port or using a real key.
const route = require('../routes/assistantRoutes').stack.find(layer => layer.route.path === '/chat');
const limiter = route.route.stack[1].handle;
process.env.GEMINI_API_KEY = 'test-only';
process.env.GEMINI_MODEL = 'gemini-3.6-flash';
delete process.env.GROQ_API_KEY;

function ask(text) {
    return chat({ body: { messages: [{ role: 'user', text }] } }, {
        json: payload => payload
    });
}

test('campus users get independent limits and recover after one minute', t => {
    const env = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    t.after(() => {
        if (env === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = env;
    });
    const now = t.mock.method(Date, 'now', () => 1000);
    function send(id) {
        const req = { ip: '192.0.2.1', session: { user: { id } }, headers: { accept: 'application/json' } };
        const res = {
            set(name, value) { this[name] = value; },
            status(code) { this.code = code; return this; },
            json() { return this; }
        };
        return limiter(req, res, () => 200);
    }
    for (let i = 0; i < 15; i++) assert.equal(send(1), 200);
    const blocked = send(1);
    assert.equal(blocked.code, 429);
    assert.equal(blocked['Retry-After'], '60');
    assert.equal(send(2), 200);
    now.mock.mockImplementation(() => 61000);
    assert.equal(send(1), 200);
});

test('offline help uses the previous claim question for a withdrawal follow-up', () => {
    const { getHanapFallbackReply } = require('../services/hanapFallback');
    const answer = getHanapFallbackReply([
        { role: 'user', text: 'What if I have three pending claims?' },
        { role: 'model', text: 'You have reached the limit.' },
        { role: 'user', text: 'Where can I withdraw one?' }
    ]);
    assert.match(answer, /My Claims.*Withdraw/);
});

test('the widget prompts and scoring rules do not use Gemini', async t => {
    const request = t.mock.method(global, 'fetch', () => { throw new Error('unexpected request'); });
    assert.match((await ask('How do I report a lost item?')).reply, /items\/new/);
    const claims = await ask('How does the ownership claim process work?');
    assert.ok(claims.reply.includes(ANSWER_MATCH_THRESHOLD + '%'));
    assert.match((await ask('I found a wallet listed as lost. Do I need 80%?')).reply, /no minimum/);
    assert.equal(request.mock.callCount(), 0);
});

test('a provider timeout switches models and quota backoff avoids repeated requests', async t => {
    let now = Date.now();
    t.mock.method(Date, 'now', () => now);
    const calls = [];
    t.mock.method(global, 'fetch', async url => {
        calls.push(String(url));
        if (calls.length === 1) throw new DOMException('timeout', 'AbortError');
        if (calls.length === 3) {
            return Response.json({ error: { code: 429, details: [{ retryDelay: '22s' }] } }, { status: 429 });
        }
        return Response.json({ candidates: [{ content: { parts: [{ text: 'Recovered' }] } }] });
    });
    assert.equal((await ask('Where do I see my reports?')).reply, 'Recovered');
    assert.match(calls[0], /gemini-3.6-flash/);
    assert.match(calls[1], /gemini-3.1-flash-lite/);
    const limited = await ask('How do I browse the catalog?');
    assert.equal(limited.source, 'fallback');
    assert.equal(limited.retryAfter, 22);
    assert.match(limited.reply, /catalog/);
    now += 12000;
    assert.equal((await ask('Where is Settings?')).retryAfter, 10);
    assert.equal(calls.length, 3);
    now += 11000;
    assert.equal((await ask('Where is Settings?')).source, 'gemini');
    assert.match(calls[3], /flash-lite/);
    now += 40000;
    await ask('Where is Settings?');
    assert.match(calls[4], /gemini-3.6-flash/);
});

test('Gemini quota switches to Groq, handles both limits, then returns to Gemini', async t => {
    process.env.GROQ_API_KEY = 'test-groq';
    t.after(() => { delete process.env.GROQ_API_KEY; });
    let now = Date.now();
    t.mock.method(Date, 'now', () => now);
    const calls = [];
    const history = [
        { role: 'user', text: 'Can I report a wallet?' },
        { role: 'model', text: 'Yes, use Report an Item.' },
        { role: 'user', text: 'Can I attach photos?' }
    ];
    t.mock.method(global, 'fetch', async (url, init) => {
        calls.push({ url: String(url), init });
        if (calls.length === 1) return Response.json({ error: { code: 429 } }, { status: 429 });
        if (calls.length === 2) return Response.json({ choices: [{ message: { content: 'Yes.' } }] });
        if (calls.length === 3) return new Response('', { status: 429, headers: { 'Retry-After': '10' } });
        if (calls.length === 4) return Response.json({ choices: [] });
        return Response.json({ candidates: [{ content: { parts: [{ text: 'Back online' }] } }] });
    });
    const result = await chat({ body: { messages: history } }, { json: payload => payload });
    assert.deepEqual(result, { reply: 'Yes.', source: 'groq' });
    const backup = calls[1];
    assert.equal(backup.url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(backup.init.headers.Authorization, 'Bearer test-groq');
    const body = JSON.parse(backup.init.body);
    assert.equal(body.model, 'openai/gpt-oss-20b');
    assert.deepEqual(body.messages.map(m => m.role), ['system', 'user', 'assistant', 'user']);
    assert.equal(body.messages[3].content, history[2].text);
    assert.equal((await ask('Where is the catalog?')).source, 'fallback');
    assert.equal(calls[2].url, backup.url);
    assert.equal((await ask('Where is my profile?')).source, 'fallback');
    assert.equal(calls.length, 3);
    now += 11000;
    assert.equal((await ask('Can I search?')).source, 'fallback');
    assert.equal(calls[3].url, backup.url);
    now += 50000;
    assert.equal((await ask('What is HANAP?')).source, 'gemini');
    assert.match(calls[4].url, /gemini-3.6-flash/);
});

test('Groq is used after both Gemini models time out, never for a blocked reply', async t => {
    process.env.GROQ_API_KEY = 'test-groq';
    t.after(() => { delete process.env.GROQ_API_KEY; });
    const calls = [];
    t.mock.method(global, 'fetch', async url => {
        calls.push(String(url));
        if (calls.length === 1) return Response.json({ promptFeedback: { blockReason: 'SAFETY' } });
        if (calls.length <= 3) throw new DOMException('timeout', 'AbortError');
        throw new Error('simulated Groq outage');
    });
    assert.equal((await ask('Question one')).source, 'fallback');
    assert.equal(calls.length, 1);
    assert.equal((await ask('Question two')).source, 'fallback');
    assert.match(calls[1], /gemini-3.6-flash/);
    assert.match(calls[2], /gemini-3.1-flash-lite/);
    assert.match(calls[3], /api\.groq\.com/);
});

test('long conversations stay valid and malformed responses do not poison follow-ups', async () => {
    const elements = {};
    const requests = [];
    const element = () => ({
        dataset: {}, focus() {}, remove() {}, append() {},
        addEventListener(name, handler) { this[name] = handler; }
    });
    const document = {
        createElement: element,
        getElementById(id) { return elements[id] ??= element(); },
        addEventListener(name, handler) { if (name === 'DOMContentLoaded') handler(); }
    };
    let response;
    vm.runInNewContext(fs.readFileSync(require.resolve('../public/js/assistant.js'), 'utf8'), {
        document, AbortController, setTimeout, clearTimeout,
        fetch: async (_, options) => {
            requests.push(JSON.parse(options.body).messages);
            return response;
        }
    });
    async function submit(text, result) {
        response = result;
        elements.hanapAssistantInput.value = text;
        elements.hanapAssistantForm.submit({ preventDefault() {} });
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(elements.hanapAssistantSend.disabled, false);
    }
    await submit('retry me', new Response('<html>error</html>'));
    assert.equal(elements.hanapAssistantInput.value, 'retry me');
    await submit('busy', new Response('', { status: 429, headers: { 'Retry-After': '4' } }));
    assert.equal(elements.hanapAssistantInput.value, 'busy');
    for (let i = 0; i < 16; i++) {
        const size = i < 8 ? 10 : 1000;
        await submit('x'.repeat(size), Response.json({ reply: 'a'.repeat(size * 2) }));
        const history = requests.at(-1);
        if (!i) assert.equal(history.length, 1);
        assert.ok(history.length <= 12);
        assert.ok(history.reduce((n, msg) => n + msg.text.length, 0) <= 6000);
        history.forEach((msg, index) => {
            assert.equal(msg.role, index % 2 ? 'model' : 'user');
            assert.ok(msg.text.length <= 1000);
        });
    }
    assert.equal(requests.at(-1).length, 5);
});
