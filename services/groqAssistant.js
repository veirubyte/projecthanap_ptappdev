const { SYSTEM_INSTRUCTION } = require('./assistantPrompt');

let retryAt = 0;

async function generateGroqReply(messages, deadline) {
    const token = process.env.GROQ_API_KEY?.trim();
    const remaining = deadline - Date.now();
    if (!token || remaining < 1000 || Date.now() < retryAt) {
        return null;
    }
    retryAt = 0;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(Math.min(remaining, 7000)),
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'openai/gpt-oss-20b',
            reasoning_effort: 'low',
            include_reasoning: false,
            max_completion_tokens: 768,
            temperature: 0.4,
            messages: [
                { role: 'system', content: SYSTEM_INSTRUCTION },
                ...messages.map(({ role, text }) => ({
                    role: role === 'model' ? 'assistant' : 'user',
                    content: text
                }))
            ]
        })
    });
    if (!response.ok) {
        if (response.status === 429) {
            const seconds = Number(response.headers.get('retry-after')) || 60;
            retryAt = Date.now() + Math.max(1, seconds) * 1000;
        }
        console.warn('HANAP Groq unavailable', response.status);
        return null;
    }
    const choice = (await response.json())?.choices?.[0];
    const reply = choice?.message?.content;
    if (choice?.finish_reason === 'content_filter' || typeof reply !== 'string') return null;
    return reply.trim() || null;
}

module.exports = { generateGroqReply };
