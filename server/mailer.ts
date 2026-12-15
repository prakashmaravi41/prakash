import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

export interface ResetEmailPayload {
  toEmail: string;
  userName: string;
  code: string;
  expiresInMinutes: number;
}

export type ResetEmailSender = (payload: ResetEmailPayload) => Promise<void>;

export function loadLocalEnvFile(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    process.loadEnvFile(envPath);
  } catch {
    // ignore malformed or unreadable .env
  }
}

export function isGmailSmtpConfigured(): boolean {
  loadLocalEnvFile();
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export async function sendGmailResetCode(payload: ResetEmailPayload): Promise<void> {
  loadLocalEnvFile();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) {
    throw new Error(
      'Gmail SMTP is not configured. Set SMTP_USER and SMTP_PASS (Gmail App Password) in .env.',
    );
  }

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT ?? 465);
  const from = process.env.SMTP_FROM?.trim() || `CloudPulse FinOps <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to: payload.toEmail,
    subject: 'CloudPulse FinOps — Password Reset Verification Code',
    text: [
      `Hello ${payload.userName},`,
      '',
      `Your CloudPulse FinOps password reset verification code is: ${payload.code}`,
      `This code expires in ${payload.expiresInMinutes} minutes.`,
      '',
      'If you did not request a password reset, you can safely ignore this email.',
    ].join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0f172a; margin-top: 0;">CloudPulse FinOps</h2>
        <p style="color: #334155;">Hello ${payload.userName},</p>
        <p style="color: #334155;">Use the verification code below to reset your password:</p>
        <div style="background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
          <span style="font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #3730a3;">${payload.code}</span>
        </div>
        <p style="color: #64748b; font-size: 13px;">This code expires in ${payload.expiresInMinutes} minutes. If you did not request this reset, ignore this email.</p>
      </div>
    `,
  });
}
