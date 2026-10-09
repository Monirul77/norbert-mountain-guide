/*
 * Exercises the REAL Nodemailer/SMTP stack (no mocking) against a port
 * nothing is listening on, so `send()` fails the way it would in production
 * if Mailpit or a provider is unreachable — proving the failure actually
 * propagates as a rejected promise end-to-end, not just through a mock.
 */
import { describe, expect, it } from "vitest";

import { createSmtpTransport } from "../../../../src/lib/email/transports/smtp.js";

// Vanishingly unlikely to have anything listening; a short timeout keeps the
// test fast regardless of whether the OS replies ECONNREFUSED immediately.
const UNREACHABLE_PORT = 59_999;

describe("SMTP transport — real connection failure", () => {
  it("rejects when the SMTP server is unreachable", async () => {
    const transport = createSmtpTransport({
      host: "127.0.0.1",
      port: UNREACHABLE_PORT,
      secure: false,
      connectionTimeoutMs: 1000,
    });

    await expect(
      transport.send({
        to: "anna@example.at",
        from: "no-reply@localhost",
        subject: "x",
        text: "x",
        html: "<p>x</p>",
      }),
    ).rejects.toThrow();

    await transport.close?.();
  }, 10_000);

  it("verify() also rejects against an unreachable server", async () => {
    const transport = createSmtpTransport({
      host: "127.0.0.1",
      port: UNREACHABLE_PORT,
      secure: false,
      connectionTimeoutMs: 1000,
    });

    await expect(transport.verify?.()).rejects.toThrow();
    await transport.close?.();
  }, 10_000);
});
