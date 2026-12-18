const { GoogleGenAI } = require('@google/genai');
const { SYSTEM_INSTRUCTION } = require('./assistantPrompt');

const BACKUP_MODEL = 'gemini-3.1-flash-lite';
// Per warm server instance. Only timestamps are shared between users.
let primaryRetryAt = 0;
let quotaRetryAt = 0;
const NETWORK_ERROR_CODES = new Set([
    'ECONNRESET',
    'ECONNREFUSED',
    'EHOSTUNREACH',
    'ENETUNREACH',
    'EAI_AGAIN',
    'ETIMEDOUT',
    'UND_ERR_CONNECT_TIMEOUT',
    'UND_ERR_HEADERS_TIMEOUT',
    'UND_ERR_SOCKET'
]);

async function generateAssistantReply(messages) {
    const apiKey = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim();
    if (!apiKey) {
        const error = new Error('GEMINI_API_KEY is not configured.');
        error.code = 'GEMINI_NOT_CONFIGURED';
        throw error;
    }

    if (Date.now() < quotaRetryAt) {
        throw Object.assign(new Error('Gemini quota cooldown'), {
            code: 'GEMINI_QUOTA_ERROR', retryAfter: Math.ceil((quotaRetryAt - Date.now()) / 1000)
        });
    }
    quotaRetryAt = 0;

    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.6-flash';
    const ai = new GoogleGenAI({ apiKey });
    if (model !== BACKUP_MODEL && Date.now() >= primaryRetryAt) {
        primaryRetryAt = 0;
        try {
            return await requestReply(ai, model, messages, 8000);
        } catch (error) {
            if (!['GEMINI_TIMEOUT', 'GEMINI_PROVIDER_ERROR'].includes(error.code)) throw error;
            primaryRetryAt = Date.now() + 60_000;
            console.warn('HANAP assistant switching to Flash Lite:', error.code, error.status);
        }
    }
    return requestReply(ai, BACKUP_MODEL, messages, 6000);
}

async function requestReply(ai, model, messages, timeout) {
    try {
        const response = await ai.models.generateContent({
            model,
            contents: messages.map(message => ({
                role: message.role,
                parts: [{ text: message.text }]
            })),
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                maxOutputTokens: 350,
                temperature: 0.4,
                thinkingConfig: model.startsWith('gemini-3') ? { thinkingLevel: 'minimal' } : undefined,
                // Gemini rejects server deadlines under 10s. Bound each attempt locally.
                abortSignal: AbortSignal.timeout(timeout),
                httpOptions: {
                    timeout: 15000,
                    retryOptions: { attempts: 1 }
                }
            }
        });

        const reply = response.text && response.text.trim();
        if (!reply) {
            const error = new Error('Gemini returned no text response.');
            error.code = 'GEMINI_EMPTY_RESPONSE';
            throw error;
        }

        return reply;
    } catch (error) {
        if (error.name === 'AbortError' || error.name === 'TimeoutError') {
            const timeoutError = new Error('Gemini request timed out.');
            timeoutError.code = 'GEMINI_TIMEOUT';
            throw timeoutError;
        }

        const status = Number(error.status || error.response?.status);
        if (status === 429) {
            // The SDK serializes Google's RetryInfo in the API error message.
            const delay = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(error.message);
            error.retryAfter = Math.ceil(Number(delay?.[1]) || 60);
            quotaRetryAt = Math.max(quotaRetryAt, Date.now() + error.retryAfter * 1000);
        }
        if (status) {
            error.status = status;
            error.code = status === 401 || status === 403
                ? 'GEMINI_AUTH_ERROR'
                : status === 404
                    ? 'GEMINI_MODEL_ERROR'
                    : status === 429
                        ? 'GEMINI_QUOTA_ERROR'
                        : status >= 500
                            ? 'GEMINI_PROVIDER_ERROR'
                            : 'GEMINI_REQUEST_ERROR';
        } else if (NETWORK_ERROR_CODES.has(error.code) || NETWORK_ERROR_CODES.has(error.cause?.code)) {
            error.code = 'GEMINI_NETWORK_ERROR';
        }
        throw error;
    }
}

module.exports = { generateAssistantReply };
