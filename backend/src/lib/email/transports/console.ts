/*
 * Console transport: logs the rendered message instead of sending it.
 *
 * This is the default everywhere except a real deployment (see
 * `src/config/env.ts`'s `EMAIL_TRANSPORT`), and is always used in tests, so
 * the test suite never depends on network access or a running mail server.
 *
 * Logging the full message content here is safe by construction: every
 * template under `src/lib/email/templates/` is responsible for never putting
 * sensitive data (the waiver's medical notes) into an EmailMessage body in
 * the first place — see `waiver.ts`'s `WaiverNotificationData`, which has no
 * field capable of holding it. This transport does not re-check that; it
 * trusts the message it's handed, the same as the SMTP transport does.
 */
import { randomUUID } from "node:crypto";
import type { EmailLogger, EmailMessage, EmailSendInfo, EmailTransport } from "../types.js";

export function createConsoleTransport(logger: EmailLogger): EmailTransport {
  return {
    name: "console",

    async send(message: EmailMessage): Promise<EmailSendInfo> {
      const id = `console-${randomUUID()}`;

      logger.info(
        {
          event: "email.console_send",
          id,
          to: message.to,
          from: message.from,
          replyTo: message.replyTo,
          subject: message.subject,
          attachmentCount: message.attachments?.length ?? 0,
          text: message.text,
        },
        "email not sent — console transport",
      );

      return { id };
    },

    async verify(): Promise<void> {
      // Always "reachable" — there is nothing to connect to.
    },

    async close(): Promise<void> {
      // Nothing held open.
    },
  };
}
