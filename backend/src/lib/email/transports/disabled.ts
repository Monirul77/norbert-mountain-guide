/*
 * Disabled transport: email sending is a deliberate no-op. Never touches the
 * network, never requires MAIL_* credentials, never logs the message body.
 *
 * This is distinct from the `console` transport, which still logs the full
 * rendered message as a dev-visibility convenience. `disabled` exists for a
 * phase where even that should not happen — e.g. local development with no
 * SMTP/Gmail/any provider reachable or configured at all, with nothing more
 * than "did this route still work" to verify.
 *
 * Reported via `EmailSendInfo.skipped`, not as a success or a failure:
 * `sendTransactionalEmails` (email/index.ts) treats a skipped send as
 * `ok: false` so `notificationSentAt`/`autoresponseSentAt` correctly stay
 * null (nothing was sent), but excludes it from `summarizeEmailFailures`
 * (submissionHelpers.ts) so the submission's `emailError` column stays null
 * too — an intentional no-op is not an SMTP failure.
 */
import type { EmailLogger, EmailMessage, EmailSendInfo, EmailTransport } from "../types.js";

export function createDisabledTransport(logger: EmailLogger): EmailTransport {
  return {
    name: "disabled",

    async send(message: EmailMessage): Promise<EmailSendInfo> {
      logger.info(
        { event: "email.disabled", to: message.to, subject: message.subject },
        "email sending is disabled — message not sent",
      );
      return { skipped: true };
    },

    async verify(): Promise<void> {
      // Nothing to verify — there is no destination to reach.
    },

    async close(): Promise<void> {
      // Nothing held open.
    },
  };
}
