const { ANSWER_MATCH_THRESHOLD } = require('./answerMatch');

const REPORT_GUIDE = 'Open Report an Item (/items/new), choose Lost or Found, and fill in the item details and location. Add photos if available, then submit. Guests can only report lost items and should turn found property in to Campus Security.';
const FOUND_SCORE = `For a Found listing, the owner must answer all verification questions, if present, with an average match of at least ${ANSWER_MATCH_THRESHOLD}% to submit a claim.`;
const LOST_SCORE = 'For a Lost listing, the finder must answer any verification questions, but there is no minimum score. The finder can submit even with a low match.';
const CLAIM_GUIDE = `Open an active listing in the Catalog (/catalog) and provide the requested proof on its page. ${FOUND_SCORE} ${LOST_SCORE} Open My Claims (/claims) to follow up or send a message.`;
const PENDING_GUIDE = 'You can have up to three pending claims. To free a slot, open My Claims (/claims), choose Withdraw on a pending claim you no longer need, and confirm. Otherwise, wait for a claim to be resolved.';

// Serve common prompts and the scoring rules directly from the app.
const SHORTCUTS = new Map([
    ['how do i report a lost item?', REPORT_GUIDE],
    ['how does the ownership claim process work?', CLAIM_GUIDE],
    ['how do claims work?', CLAIM_GUIDE]
]);

function getShortcutReply(question) {
    if (/\b(match score|score|threshold|match percentage)\b|\d+\s*%/i.test(question)) {
        const lost = /\b(lost (item )?(report|listing|post)|listed as lost|reported (as )?lost)\b/i.test(question);
        const found = /\b(found (item )?(report|listing|post)|listed as found|reported (as )?found)\b/i.test(question);
        if (lost && found) return CLAIM_GUIDE;
        if (lost) return LOST_SCORE;
        if (found) return FOUND_SCORE;
    }
    return SHORTCUTS.get(question.trim().toLowerCase());
}

const HELP_TOPICS = [
    {
        matches: /\b(forgot|reset|recover|can't log in|cannot log in|locked out).{0,35}\b(password|account|login)?\b|\b(password|account).{0,25}\b(reset|recovery)\b/i,
        reply: 'To reset a forgotten password, open the Sign In page and choose Forgot Password. Enter your registered email, verify the one-time code, then set a new password. If the code does not arrive, check your email address and contact the system administrator.'
    },
    {
        matches: /\b(register|registration|sign ?up|create an account|institutional email|student account|staff account|login|log in|sign ?in)\b/i,
        reply: 'Use Register to create an account and Sign In to access HANAP. Institutional accounts must use the appropriate CSPC email domain shown on the registration form. If you already have an account but cannot access it, use Forgot Password.'
    },
    {
        matches: /\b(mfa|two.factor|one.time code|otp|verification code|login code|email code)\b/i,
        reply: 'HANAP can use email multi-factor authentication (MFA). Manage MFA in Settings; enabling or disabling it requires your password. If a code is not arriving, check your registered email and contact the system administrator.'
    },
    {
        matches: /\b(report|post|list|submit|add|upload).{0,35}\b(lost|found|item|belonging)\b|\b(lost|found)\b|\b(item|belonging).{0,25}\b(lost|found)\b/i,
        excludes: /\b(claims?|ownership|search|browse|catalog)\b/i,
        reply: REPORT_GUIDE
    },
    {
        matches: /\b(claims?|ownership|prove.*own|match engine|match score|verification questions?|threshold)\b/i,
        excludes: /\b(claim status|my claims|messages?|chat)\b/i,
        reply: CLAIM_GUIDE
    },
    {
        matches: /\b(catalog|search|browse|find|look for)\b|\b(item|belonging|report|listing).{0,35}\b(catalog|search|browse)\b/i,
        reply: 'Open the Catalog (/catalog) to browse item reports. Use the available search and filters to narrow listings, then open a listing to see its details. Sign in if you want to submit a claim or report an item.'
    },
    {
        matches: /\b(security desk|security office|custody|hand.?over|guest|visitor)\b/i,
        reply: 'Guests can browse the public Catalog, report lost items from their Dashboard, and verify identity at the Security Desk (/claims/guest-claim). For physical custody items, visit Campus Security with a valid ID.'
    },
    {
        matches: /\b(chat|messages?|messaging|contact.*finder|contact.*claimant|phone number)\b/i,
        reply: 'Open My Claims (/claims), then select a claim to view its conversation. Contact details are protected in claim messages; do not share passwords, verification answers, or other sensitive information.'
    },
    {
        matches: /\b(notification|notifications|email alert|alerts)\b/i,
        reply: 'Sign in and open Settings to manage your notification preferences. If you are not receiving account or MFA emails, check your registered email and contact the system administrator.'
    },
    {
        matches: /\b(theme|dark mode|light mode|appearance|display)\b/i,
        reply: 'Open Settings and choose the Light or Dark theme preference. Your theme choice is saved in this browser.'
    },
    {
        matches: /\b(profile|change.*(name|phone|details)|account details|delete.*account|change password)\b/i,
        reply: 'Open Settings to manage your profile and account security. You can update profile details or change your password there; some changes require your current password. Account deletion is also available in Settings.'
    },
    {
        matches: /\b(admin|administrator|security staff|custody intake|audit log|archive)\b/i,
        reply: 'Administrative pages are restricted to authorized administrator accounts. If you are authorized, sign in and use the relevant Admin navigation page. If you believe you need access, contact the system administrator.'
    },
    {
        matches: /\b(privacy|private|database|records|my reports?|my claims?|report status|claim status|account status|my account|my profile)\b/i,
        reply: 'The HANAP assistant cannot access or change accounts, reports, claims, or private messages. Sign in and check My Reports (/my-reports) or My Claims (/claims) for your own activity. Never share your password or private verification answers in chat.'
    }
];

function getHanapFallbackReply(messages) {
    const latestMessage = messages[messages.length - 1];
    const question = latestMessage.text;
    const previousQuestion = messages[messages.length - 3]?.text || '';
    if (/\b(pending claims?|claim limit|how many claims)\b/i.test(question) ||
        (/\b(withdraw|cancel)\b/i.test(question) && /\bclaims?\b/i.test(question + ' ' + previousQuestion))) {
        return PENDING_GUIDE;
    }
    const replies = HELP_TOPICS
        .filter(topic => topic.matches.test(question) && !(topic.excludes && topic.excludes.test(question)))
        .slice(0, 2)
        .map(topic => topic.reply);

    if (replies.length > 0) {
        return replies.join('\n\n');
    }

    return 'I can help with HANAP account access, browsing the Catalog, reporting lost or found items, ownership claims, claim messages, Settings, and Security Desk procedures. I cannot look up personal records or change account information. Tell me which page or step you need help with, or contact the system administrator for account-specific issues.';
}

module.exports = { getHanapFallbackReply, getShortcutReply, REPORT_GUIDE, CLAIM_GUIDE, PENDING_GUIDE };
