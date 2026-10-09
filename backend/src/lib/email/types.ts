/*
 * Provider-independent email types.
 *
 * `EmailTransport` is the seam between "an email needs to go out" and "how it
 * actually gets there" — a form handler (Phase 4–5) only ever talks to this
 * interface, never to Nodemailer or any specific provider directly. Swapping
 * providers, or routing all mail through a console log in tests, is then a
 * matter of choosing which transport `createEmailTransport()` returns.
 */

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
}

export interface EmailMessage {
  to: string;
  /** Defaults to the transport's configured `from` address when omitted. */
  from?: string;
  /**
   * Lets the guide reply directly to the submitter from their normal inbox.
   * Set to the submitter's address on a guide-notification message; set to
   * the guide's own address on a user-confirmation message, so a reply to
   * the confirmation reaches a human.
   */
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
  attachments?: EmailAttachment[];
}

export interface EmailSendInfo {
  /** Provider message id, when the provider gives one. */
  id?: string;
  /**
   * Set by a transport that intentionally does not send (e.g. the `disabled`
   * transport). Distinguishes "nothing was sent, on purpose" from both a
   * real send and a real failure — see `sendTransactionalEmails` in
   * `email/index.ts`.
   */
  skipped?: boolean;
}

export interface EmailTransport {
  /** Identifies the transport in logs — "console" or "smtp". */
  readonly name: string;
  send(message: EmailMessage): Promise<EmailSendInfo>;
  /** Confirms the transport can actually reach its server. Not all transports need this. */
  verify?(): Promise<void>;
  /** Releases any held connections (e.g. an SMTP pool). Safe to call more than once. */
  close?(): Promise<void>;
}

/** The output of rendering a template: ready to drop into an EmailMessage. */
export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

/**
 * The minimal logging surface this module needs. Deliberately not `pino.Logger`
 * itself: Fastify's `request.log` / `app.log` is a `FastifyBaseLogger`, which
 * wraps pino but isn't structurally identical to it, and this module should
 * accept either without the caller needing an adapter.
 */
export interface EmailLogger {
  info(obj: Record<string, unknown>, msg?: string): void;
  error(obj: Record<string, unknown>, msg?: string): void;
}
