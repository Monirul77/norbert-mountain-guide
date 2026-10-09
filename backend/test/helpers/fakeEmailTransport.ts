import type { EmailMessage, EmailSendInfo, EmailTransport } from "../../src/lib/email/types.js";

export interface FakeEmailTransport extends EmailTransport {
  sent: EmailMessage[];
  /** Addresses (exact `to` match) whose send() should reject, with the given error message. */
  failFor: Map<string, string>;
}

/**
 * A fully in-memory EmailTransport for integration tests: records every
 * message it was asked to send, and can be told to fail for specific
 * recipients so a route's "email failed but submission still succeeded"
 * path can be exercised deterministically — no real network, no log parsing.
 */
export function createFakeEmailTransport(): FakeEmailTransport {
  const sent: EmailMessage[] = [];
  const failFor = new Map<string, string>();

  return {
    name: "fake",
    sent,
    failFor,

    async send(message: EmailMessage): Promise<EmailSendInfo> {
      const failureReason = failFor.get(message.to);
      if (failureReason !== undefined) {
        throw new Error(failureReason);
      }
      sent.push(message);
      return { id: `fake-${sent.length}` };
    },

    async verify(): Promise<void> {},
    async close(): Promise<void> {},
  };
}
