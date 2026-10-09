import { describe, expect, it } from "vitest";

import { createDisabledTransport } from "../../../../src/lib/email/transports/disabled.js";
import { createCollectingLogger } from "../../../helpers/collectingLogger.js";

const baseMessage = {
  to: "anna@example.at",
  from: "Norbert Mountain Guide <no-reply@localhost>",
  subject: "Test subject",
  text: "Plain text body",
  html: "<p>HTML body</p>",
};

describe("disabled transport", () => {
  it("identifies itself as 'disabled'", () => {
    const transport = createDisabledTransport(createCollectingLogger());
    expect(transport.name).toBe("disabled");
  });

  it("reports the send as skipped, never as a provider id", async () => {
    const transport = createDisabledTransport(createCollectingLogger());
    const result = await transport.send(baseMessage);
    expect(result).toEqual({ skipped: true });
  });

  it("never logs the message body, even though it logs that a send was skipped", async () => {
    const logger = createCollectingLogger();
    const transport = createDisabledTransport(logger);
    const secret = "a secret that must never be logged";

    await transport.send({ ...baseMessage, text: secret, html: `<p>${secret}</p>` });

    expect(logger.calls).toHaveLength(1);
    expect(logger.calls[0]?.level).toBe("info");
    expect(logger.calls[0]?.obj.event).toBe("email.disabled");
    expect(JSON.stringify(logger.calls[0]?.obj)).not.toContain(secret);
  });

  it("verify() and close() resolve without doing anything observable", async () => {
    const transport = createDisabledTransport(createCollectingLogger());
    await expect(transport.verify?.()).resolves.toBeUndefined();
    await expect(transport.close?.()).resolves.toBeUndefined();
  });

  it("never throws, regardless of how many times send is called", async () => {
    const transport = createDisabledTransport(createCollectingLogger());
    await expect(transport.send(baseMessage)).resolves.toBeDefined();
    await expect(transport.send(baseMessage)).resolves.toBeDefined();
  });
});
