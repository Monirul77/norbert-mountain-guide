/*
 * SMTP transport via Nodemailer. Points at Mailpit in development (port 1025,
 * no auth) and at a real provider in production via the same MAIL_* settings.
 */
import nodemailer from "nodemailer";

import type { Env } from "../../../config/env.js";
import type { EmailMessage, EmailSendInfo, EmailTransport } from "../types.js";

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  connectionTimeoutMs: number;
}

export function smtpConfigFromEnv(env: Env): SmtpConfig {
  return {
    host: env.MAIL_HOST,
    port: env.MAIL_PORT,
    secure: env.MAIL_SECURE,
    user: env.MAIL_USER,
    pass: env.MAIL_PASS,
    connectionTimeoutMs: env.MAIL_CONNECTION_TIMEOUT_MS,
  };
}

export function createSmtpTransport(config: SmtpConfig): EmailTransport {
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    // Mailpit accepts unauthenticated connections; omit `auth` entirely
    // rather than sending empty credentials, which some servers reject.
    ...(config.user && config.pass ? { auth: { user: config.user, pass: config.pass } } : {}),
    connectionTimeout: config.connectionTimeoutMs,
    greetingTimeout: config.connectionTimeoutMs,
    socketTimeout: config.connectionTimeoutMs,
  });

  return {
    name: "smtp",

    async send(message: EmailMessage): Promise<EmailSendInfo> {
      const info = await transporter.sendMail({
        to: message.to,
        from: message.from,
        replyTo: message.replyTo,
        subject: message.subject,
        text: message.text,
        html: message.html,
        attachments: message.attachments?.map((attachment) => ({
          filename: attachment.filename,
          content: attachment.content,
          contentType: attachment.contentType,
        })),
      });

      return { id: info.messageId };
    },

    async verify(): Promise<void> {
      await transporter.verify();
    },

    async close(): Promise<void> {
      transporter.close();
    },
  };
}
