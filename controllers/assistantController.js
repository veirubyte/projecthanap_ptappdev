const { generateAssistantReply } = require('../services/geminiAssistant');
const { generateGroqReply } = require('../services/groqAssistant');
const { getHanapFallbackReply, getShortcutReply } = require('../services/hanapFallback');

const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_LENGTH = 6000;
const FAILOVER_CODES = new Set([
    'GEMINI_QUOTA_ERROR', 'GEMINI_TIMEOUT', 'GEMINI_PROVIDER_ERROR', 'GEMINI_NETWORK_ERROR'
]);

function validateMessages(messages) {
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
        return null;
    }

    let totalLength = 0;
    const validatedMessages = [];
    for (const message of messages) {
        if (!message || !['user', 'model'].includes(message.role) ||
            typeof message.text !== 'string') {
            return null;
        }

        const text = message.text.trim();
        if (!text || text.length > MAX_MESSAGE_LENGTH) {
            return null;
        }

        totalLength += text.length;
        if (totalLength > MAX_HISTORY_LENGTH) {
            return null;
        }

        validatedMessages.push({ role: message.role, text });
    }

    if (validatedMessages[validatedMessages.length - 1].role !== 'user') {
        return null;
    }

    return validatedMessages;
}

async function chat(req, res) {
    const messages = validateMessages(req.body && req.body.messages);
    if (!messages) {
        return res.status(400).json({ error: 'Send a message under 1,000 characters to continue.' });
    }

    const shortcut = getShortcutReply(messages[messages.length - 1].text);
    if (shortcut) return res.json({ reply: shortcut, source: 'guide' });

    // Leave time for the browser to receive an answer before its 20s timeout.
    const deadline = Date.now() + 17500;
    try {
        const reply = await generateAssistantReply(messages);
        return res.json({ reply, source: 'gemini' });
    } catch (error) {
        if (FAILOVER_CODES.has(error.code)) {
            try {
                const reply = await generateGroqReply(messages, deadline);
                if (reply) return res.json({ reply, source: 'groq' });
            } catch (groqError) {
                // Provider errors may contain credentials or chat content.
                console.warn('HANAP Groq request failed', groqError.name);
            }
        }
        if (!error.retryAfter || error.status) {
            console.warn('HANAP assistant using built-in help:', error.code, error.status);
        }
        return res.json({
            reply: getHanapFallbackReply(messages),
            source: 'fallback',
            retryAfter: error.retryAfter
        });
    }
}

module.exports = { chat };
