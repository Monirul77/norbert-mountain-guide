
/*
 * Email transport factory and the send-with-graceful-failure orchestrator.
 */
import type { Env } from "../../config/env.js";
import { createConsoleTransport } from "./transports/console.js";
import { createDisabledTransport } from "./transports/disabled.js";
import { createSmtpTransport, smtpConfigFromEnv } from "./transports/smtp.js";
import { createMicrosoftGraphTransport } from "./transports/microsoft-graph.js";
import type { EmailLogger, EmailMessage, EmailTransport } from "./types.js";

export * from "./types.js";
export { escapeHtml, htmlRow, renderLayout, textRow } from "./layout.js";
export { createConsoleTransport } from "./transports/console.js";
export { createDisabledTransport } from "./transports/disabled.js";
export { createSmtpTransport, smtpConfigFromEnv, type SmtpConfig } from "./transports/smtp.js";
export { createMicrosoftGraphTransport } from "./transports/microsoft-graph.js";
export * from "./templates/registration.js";
export * from "./templates/feedback.js";
export * from "./templates/skillAssessment.js";
export * from "./templates/waiver.js";

/** Picks the transport named by `env.EMAIL_TRANSPORT`. */
export function createEmailTransport(env: Env, logger: EmailLogger): EmailTransport {
  switch (env.EMAIL_TRANSPORT) {
    case "smtp":
      return createSmtpTransport(smtpConfigFromEnv(env));

    case "graph":
      return createMicrosoftGraphTransport({
        tenantId: env.MS_GRAPH_TENANT_ID,
        clientId: env.MS_GRAPH_CLIENT_ID,
        clientSecret: env.MS_GRAPH_CLIENT_SECRET,
        sender: env.MS_GRAPH_SENDER,
      });

    case "console":
      return createConsoleTransport(logger);

    case "disabled":
      return createDisabledTransport(logger);
  }
}

export interface EmailOutcome {
  to: string;
  subject: string;
  ok: boolean;
  /** True when a transport intentionally skipped sending — see transports/disabled.ts. */
  skipped?: boolean;
  id?: string;
  error?: string;
}

/**
 * Sends each message independently and never throws: a submission is
 * persisted (Phase 4–5) before any email is attempted, so a mail-provider
 * blip must never be mistaken for the submission itself having failed.
 */
export async function sendTransactionalEmails(
  transport: EmailTransport,
  logger: EmailLogger,
  messages: EmailMessage[],
): Promise<EmailOutcome[]> {
  const settled = await Promise.allSettled(
    messages.map(async (message) => {
      const info = await transport.send(message);
      return { to: message.to, subject: message.subject, id: info.id, skipped: info.skipped };
    }),
  );

  return settled.map((result, index) => {
    const message = messages[index];
    if (!message) {
      throw new Error("sendTransactionalEmails: result/message index mismatch");
    }

    if (result.status === "fulfilled") {
      const { to, subject, id, skipped } = result.value;

      if (skipped) {
        logger.info(
          { event: "email.skipped", transport: transport.name, to, subject },
          "email sending disabled — message not sent",
        );
        return { to, subject, ok: false, skipped: true };
      }

      logger.info({ event: "email.sent", transport: transport.name, to, subject, id }, "email sent");
      return { to, subject, ok: true, id };
    }

    const error = result.reason instanceof Error ? result.reason.message : String(result.reason);
    logger.error(
      { event: "email.send_failed", transport: transport.name, to: message.to, subject: message.subject, err: error },
      "email send failed",
    );
    return { to: message.to, subject: message.subject, ok: false, error };
  });
}
