const nodemailer = require('nodemailer');

let transporter;

function getTransporter() {
    if (transporter) return transporter;

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const password = process.env.SMTP_PASSWORD || process.env.SMTP_PASS;

    if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !password) {
        if (process.env.NODE_ENV === 'production' && process.env.STRICT_SMTP === 'true') {
            const error = new Error('SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD (or SMTP_PASS) must be configured to send email.');
            error.code = 'SMTP_CONFIGURATION_MISSING';
            throw error;
        }
        transporter = nodemailer.createTransport({
            jsonTransport: true
        });
        return transporter;
    }

    const cleanPassword = typeof password === 'string' ? password.replace(/\s+/g, '') : password;
    transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass: cleanPassword }
    });

    return transporter;
}

const LUCIDE_CLOCK_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -2px; margin-right: 6px;"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>';
const LUCIDE_SHIELD_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#09436B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -2px; margin-right: 6px;"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path></svg>';

function buildBrandedEmailHtml({ title, intro, code, footerNote, iconSvg = LUCIDE_CLOCK_SVG }) {
    const codeBlock = code
        ? `<div style="background: #F1F5F9; border: 1px solid #CBD5E1; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 20px;">
              <span style="font-family: monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #2B5B84;">${code}</span>
            </div>`
        : '';

    return `
        <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #F4F7FB; border-radius: 16px; color: #0F172A;">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background: #2B5B84; color: #ffffff; padding: 10px 18px; border-radius: 12px; font-weight: 800; font-size: 16px; letter-spacing: 0.5px;">
              HANAP <span style="font-size: 12px; background: rgba(255,255,255,0.25); padding: 2px 6px; border-radius: 6px; margin-left: 4px;">CSPC</span>
            </div>
          </div>
          <div style="background: #ffffff; border-radius: 16px; padding: 28px; border: 1px solid #E2E8F0; box-shadow: 0 4px 12px rgba(15,23,42,0.04);">
            <h2 style="margin: 0 0 12px 0; color: #0F172A; font-size: 20px; font-weight: 700;">${title}</h2>
            <p style="margin: 0 0 20px 0; color: #64748B; font-size: 14px; line-height: 1.5;">${intro}</p>
            ${codeBlock}
            <p style="margin: 0; color: #94A3B8; font-size: 12px; line-height: 1.5;">${iconSvg}${footerNote}</p>
          </div>
          <div style="text-align: center; margin-top: 20px; color: #94A3B8; font-size: 11px;">
            Project HANAP &bull; Camarines Sur Polytechnic Colleges, Nabua &bull; Lost &amp; Found Portal
          </div>
        </div>
    `;
}

async function sendMfaCode(email, code) {
    const mailer = getTransporter();
    const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@cspc.edu.ph';
    const fromName = process.env.SMTP_FROM_NAME || 'Project HANAP';

    const info = await mailer.sendMail({
        from: `"${fromName}" <${fromAddress}>`,
        to: email,
        subject: 'Your Project HANAP verification code',
        text: `Your Project HANAP verification code is ${code}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
        html: buildBrandedEmailHtml({
            title: 'Verification Code',
            intro: 'Use the one-time verification code below to finish signing in to your Project HANAP account:',
            code,
            footerNote: 'This code expires in <strong>10 minutes</strong>. If you did not request this code, you can safely ignore this email.'
        })
    });

    if (!process.env.SMTP_HOST) {
        console.log(`[HANAP Email Fallback] MFA verification code for ${email}: ${code}`);
    }

    return info;
}

async function sendMfaEnabledNotice(email) {
    const mailer = getTransporter();
    const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@cspc.edu.ph';
    const fromName = process.env.SMTP_FROM_NAME || 'Project HANAP';

    const info = await mailer.sendMail({
        from: `"${fromName}" <${fromAddress}>`,
        to: email,
        subject: 'Email MFA enabled for Project HANAP',
        text: 'Email multi-factor authentication is now enabled for your Project HANAP account. A one-time code will be emailed after your password each time you sign in. If you did not enable this, contact your campus administrator.',
        html: buildBrandedEmailHtml({
            title: 'Email MFA Enabled',
            intro: 'Email multi-factor authentication is now enabled for your Project HANAP account. A one-time code will be emailed after your password each time you sign in.',
            footerNote: 'If you did not enable this setting, contact your campus administrator immediately.',
            iconSvg: LUCIDE_SHIELD_SVG
        })
    });

    if (!process.env.SMTP_HOST) {
        console.log(`[HANAP Email Fallback] MFA enabled notice sent to ${email}`);
    }

    return info;
}

async function sendPasswordResetCode(email, code) {
    const mailer = getTransporter();
    const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@cspc.edu.ph';
    const fromName = process.env.SMTP_FROM_NAME || 'Project HANAP';

    const info = await mailer.sendMail({
        from: `"${fromName}" <${fromAddress}>`,
        to: email,
        subject: 'Password Recovery Code - Project HANAP CSPC',
        text: `Your Project HANAP password recovery code is: ${code}\n\nThis code will expire in 10 minutes.\n\nIf you did not request this password reset, please ignore this email.`,
        html: buildBrandedEmailHtml({
            title: 'Password Recovery Code',
            intro: 'We received a request to reset your Project HANAP account password. Use the verification code below to proceed with setting a new password:',
            code,
            footerNote: 'This code expires in <strong>10 minutes</strong>. If you did not request a password reset, you can safely ignore this email.'
        })
    });

    if (!process.env.SMTP_HOST) {
        console.log(`[HANAP Email Fallback] Password reset verification code for ${email}: ${code}`);
    }

    return info;
}

async function verifyEmailTransport() {
    const mailer = getTransporter();
    if (typeof mailer.verify === 'function' && process.env.SMTP_HOST) {
        await mailer.verify();
    }
}

module.exports = { sendMfaCode, sendMfaEnabledNotice, sendPasswordResetCode, verifyEmailTransport };
