import { describe, expect, it } from "vitest";

import { sendTransactionalEmails } from "../../../src/lib/email/index.js";
import type { EmailMessage, EmailSendInfo, EmailTransport } from "../../../src/lib/email/types.js";
import { createCollectingLogger } from "../../helpers/collectingLogger.js";

function fakeTransport(
  behavior: (message: EmailMessage) => Promise<EmailSendInfo>,
): EmailTransport {
  return { name: "fake", send: behavior };
}

const messageA: EmailMessage = {
  to: "guide@example.at",
  subject: "Subject A",
  text: "Body A",
  html: "<p>Body A</p>",
};

const messageB: EmailMessage = {
  to: "anna@example.at",
  subject: "Subject B",
  text: "Body B",
  html: "<p>Body B</p>",
};

describe("sendTransactionalEmails — success", () => {
  it("sends every message and reports ok: true with the provider id", async () => {
    const transport = fakeTransport(async (message) => ({ id: `id-for-${message.to}` }));
    const logger = createCollectingLogger();

    const outcomes = await sendTransactionalEmails(transport, logger, [messageA, messageB]);

    expect(outcomes).toEqual([
      { to: messageA.to, subject: messageA.subject, ok: true, id: "id-for-guide@example.at" },
      { to: messageB.to, subject: messageB.subject, ok: true, id: "id-for-anna@example.at" },
    ]);
  });

  it("logs a success event for each sent message", async () => {
    const transport = fakeTransport(async () => ({ id: "abc" }));
    const logger = createCollectingLogger();

    await sendTransactionalEmails(transport, logger, [messageA]);

    expect(logger.calls).toHaveLength(1);
    expect(logger.calls[0]?.level).toBe("info");
    expect(logger.calls[0]?.obj.event).toBe("email.sent");
  });
});

describe("sendTransactionalEmails — graceful failure", () => {
  it("never throws, even when every send fails", async () => {
    const transport = fakeTransport(async () => {
      throw new Error("smtp down");
    });
    const logger = createCollectingLogger();

    await expect(sendTransactionalEmails(transport, logger, [messageA])).resolves.toBeDefined();
  });

  it("reports a failed send as ok: false with the error message", async () => {
    const transport = fakeTransport(async () => {
      throw new Error("smtp down");
    });
    const logger = createCollectingLogger();

    const [outcome] = await sendTransactionalEmails(transport, logger, [messageA]);

    expect(outcome).toEqual({ to: messageA.to, subject: messageA.subject, ok: false, error: "smtp down" });
  });

  it("attempts every message independently — one failure does not stop the others", async () => {
    let calls = 0;
    const transport = fakeTransport(async (message) => {
      calls += 1;
      if (message.to === messageA.to) throw new Error("guide mailbox unreachable");
      return { id: "ok" };
    });
    const logger = createCollectingLogger();

    const outcomes = await sendTransactionalEmails(transport, logger, [messageA, messageB]);

    expect(calls).toBe(2);
    expect(outcomes.find((o) => o.to === messageA.to)).toMatchObject({ ok: false });
    expect(outcomes.find((o) => o.to === messageB.to)).toMatchObject({ ok: true });
  });

  it("logs a failure event with the error, never with the message body", async () => {
    const secret = "a secret that must not end up in the error log";
    const transport = fakeTransport(async () => {
      throw new Error("smtp down");
    });
    const logger = createCollectingLogger();

    await sendTransactionalEmails(transport, logger, [{ ...messageA, text: secret, html: `<p>${secret}</p>` }]);

    expect(logger.calls).toHaveLength(1);
    expect(logger.calls[0]?.level).toBe("error");
    expect(logger.calls[0]?.obj.event).toBe("email.send_failed");
    expect(logger.calls[0]?.obj.err).toBe("smtp down");
    expect(JSON.stringify(logger.calls[0]?.obj)).not.toContain(secret);
  });

  it("stringifies a non-Error rejection rather than losing the reason", async () => {
    const transport = fakeTransport(async () => {
      // eslint-disable-next-line @typescript-eslint/no-throw-literal
      throw "a plain string rejection";
    });
    const logger = createCollectingLogger();

    const [outcome] = await sendTransactionalEmails(transport, logger, [messageA]);
    expect(outcome?.error).toBe("a plain string rejection");
  });
});

describe("sendTransactionalEmails — intentionally skipped (disabled transport)", () => {
  it("reports a skipped send as ok: false with skipped: true, never an error or id", async () => {
    const transport = fakeTransport(async () => ({ skipped: true }));
    const logger = createCollectingLogger();

    const [outcome] = await sendTransactionalEmails(transport, logger, [messageA]);

    expect(outcome).toEqual({ to: messageA.to, subject: messageA.subject, ok: false, skipped: true });
  });

  it("logs an info-level 'email.skipped' event, not an error", async () => {
    const transport = fakeTransport(async () => ({ skipped: true }));
    const logger = createCollectingLogger();

    await sendTransactionalEmails(transport, logger, [messageA]);

    expect(logger.calls).toHaveLength(1);
    expect(logger.calls[0]?.level).toBe("info");
    expect(logger.calls[0]?.obj.event).toBe("email.skipped");
  });

  it("never logs the message body for a skipped send either", async () => {
    const secret = "a secret that must not end up in the skipped log";
    const transport = fakeTransport(async () => ({ skipped: true }));
    const logger = createCollectingLogger();

    await sendTransactionalEmails(transport, logger, [{ ...messageA, text: secret, html: `<p>${secret}</p>` }]);

    expect(JSON.stringify(logger.calls[0]?.obj)).not.toContain(secret);
  });
});
