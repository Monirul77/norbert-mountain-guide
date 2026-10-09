import { describe, expect, it } from "vitest";

import { createConsoleTransport } from "../../../../src/lib/email/transports/console.js";
import { createCollectingLogger } from "../../../helpers/collectingLogger.js";

const baseMessage = {
  to: "anna@example.at",
  from: "Norbert Mountain Guide <no-reply@localhost>",
  subject: "Test subject",
  text: "Plain text body",
  html: "<p>HTML body</p>",
};

describe("console transport", () => {
  it("identifies itself as 'console'", () => {
    const transport = createConsoleTransport(createCollectingLogger());
    expect(transport.name).toBe("console");
  });

  it("logs the message instead of sending it, and returns a synthetic id", async () => {
    const logger = createCollectingLogger();
    const transport = createConsoleTransport(logger);

    const result = await transport.send(baseMessage);

    expect(result.id).toMatch(/^console-/);
    expect(logger.calls).toHaveLength(1);
    expect(logger.calls[0]?.level).toBe("info");
    expect(logger.calls[0]?.obj.to).toBe("anna@example.at");
    expect(logger.calls[0]?.obj.subject).toBe("Test subject");
    expect(logger.calls[0]?.obj.id).toBe(result.id);
  });

  it("includes replyTo in the logged entry when present", async () => {
    const logger = createCollectingLogger();
    const transport = createConsoleTransport(logger);

    await transport.send({ ...baseMessage, replyTo: "guide@example.at" });

    expect(logger.calls[0]?.obj.replyTo).toBe("guide@example.at");
  });

  it("reports an attachment count without embedding attachment content", async () => {
    const logger = createCollectingLogger();
    const transport = createConsoleTransport(logger);

    await transport.send({
      ...baseMessage,
      attachments: [{ filename: "waiver.pdf", content: Buffer.from("pdf-bytes"), contentType: "application/pdf" }],
    });

    expect(logger.calls[0]?.obj.attachmentCount).toBe(1);
    expect(JSON.stringify(logger.calls[0]?.obj)).not.toContain("pdf-bytes");
  });

  it("verify() and close() resolve without doing anything observable", async () => {
    const transport = createConsoleTransport(createCollectingLogger());
    await expect(transport.verify?.()).resolves.toBeUndefined();
    await expect(transport.close?.()).resolves.toBeUndefined();
  });

  it("never throws, regardless of how many times send is called", async () => {
    const transport = createConsoleTransport(createCollectingLogger());
    await expect(transport.send(baseMessage)).resolves.toBeDefined();
    await expect(transport.send(baseMessage)).resolves.toBeDefined();
  });
});
