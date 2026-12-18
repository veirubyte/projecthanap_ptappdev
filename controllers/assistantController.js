const { generateAssistantReply } = require('../services/geminiAssistant');
const { getHanapFallbackReply, getShortcutReply } = require('../services/hanapFallback');

const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_LENGTH = 6000;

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

    try {
        const reply = await generateAssistantReply(messages);
        return res.json({ reply, source: 'gemini' });
    } catch (error) {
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
