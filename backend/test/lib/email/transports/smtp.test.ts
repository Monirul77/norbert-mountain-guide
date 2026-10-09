import { afterEach, describe, expect, it, vi } from "vitest";

const sendMail = vi.fn();
const verify = vi.fn();
const close = vi.fn();
const createTransport = vi.fn((_config: Record<string, unknown>) => ({ sendMail, verify, close }));

vi.mock("nodemailer", () => ({
  default: { createTransport },
}));

// Imported AFTER the mock so smtp.ts picks up the mocked nodemailer.
const { createSmtpTransport } = await import("../../../../src/lib/email/transports/smtp.js");

const baseMessage = {
  to: "anna@example.at",
  from: "Norbert Mountain Guide <no-reply@localhost>",
  subject: "Test subject",
  text: "Plain text body",
  html: "<p>HTML body</p>",
};

afterEach(() => {
  sendMail.mockReset();
  verify.mockReset();
  close.mockReset();
  createTransport.mockClear();
});

describe("SMTP transport — configuration", () => {
  it("passes host/port/secure through to nodemailer", () => {
    createSmtpTransport({
      host: "mailpit.local",
      port: 1025,
      secure: false,
      connectionTimeoutMs: 5000,
    });

    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: "mailpit.local", port: 1025, secure: false }),
    );
  });

  it("omits auth entirely when no credentials are configured — Mailpit needs none", () => {
    createSmtpTransport({ host: "localhost", port: 1025, secure: false, connectionTimeoutMs: 5000 });

    const config = createTransport.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(config).not.toHaveProperty("auth");
  });

  it("includes auth when both user and pass are configured", () => {
    createSmtpTransport({
      host: "smtp.example.at",
      port: 587,
      secure: false,
      user: "norbert",
      pass: "hunter2",
      connectionTimeoutMs: 5000,
    });

    const config = createTransport.mock.calls[0]?.[0] as { auth?: { user: string; pass: string } };
    expect(config.auth).toEqual({ user: "norbert", pass: "hunter2" });
  });

  it("omits auth when only one of user/pass is set, rather than sending an empty credential", () => {
    createSmtpTransport({
      host: "smtp.example.at",
      port: 587,
      secure: false,
      user: "norbert",
      connectionTimeoutMs: 5000,
    });

    const config = createTransport.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(config).not.toHaveProperty("auth");
  });

  it("applies the configured timeout to connection, greeting and socket", () => {
    createSmtpTransport({ host: "localhost", port: 1025, secure: false, connectionTimeoutMs: 7777 });

    const config = createTransport.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(config.connectionTimeout).toBe(7777);
    expect(config.greetingTimeout).toBe(7777);
    expect(config.socketTimeout).toBe(7777);
  });
});

describe("SMTP transport — send", () => {
  it("maps an EmailMessage onto Nodemailer's sendMail and returns its messageId", async () => {
    sendMail.mockResolvedValue({ messageId: "<abc123@mailpit>" });
    const transport = createSmtpTransport({ host: "localhost", port: 1025, secure: false, connectionTimeoutMs: 5000 });

    const result = await transport.send({ ...baseMessage, replyTo: "guide@example.at" });

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "anna@example.at",
        from: baseMessage.from,
        replyTo: "guide@example.at",
        subject: "Test subject",
        text: "Plain text body",
        html: "<p>HTML body</p>",
      }),
    );
    expect(result.id).toBe("<abc123@mailpit>");
  });

  it("maps attachments through with their content type", async () => {
    sendMail.mockResolvedValue({ messageId: "<id>" });
    const transport = createSmtpTransport({ host: "localhost", port: 1025, secure: false, connectionTimeoutMs: 5000 });

    await transport.send({
      ...baseMessage,
      attachments: [{ filename: "waiver.pdf", content: Buffer.from("x"), contentType: "application/pdf" }],
    });

    const call = sendMail.mock.calls[0]?.[0] as { attachments?: { filename: string }[] };
    expect(call.attachments).toEqual([
      { filename: "waiver.pdf", content: Buffer.from("x"), contentType: "application/pdf" },
    ]);
  });

  it("propagates a send failure so the caller can handle it gracefully", async () => {
    sendMail.mockRejectedValue(new Error("connection refused"));
    const transport = createSmtpTransport({ host: "localhost", port: 1025, secure: false, connectionTimeoutMs: 5000 });

    await expect(transport.send(baseMessage)).rejects.toThrow("connection refused");
  });

  it("verify() delegates to the underlying transporter", async () => {
    verify.mockResolvedValue(undefined);
    const transport = createSmtpTransport({ host: "localhost", port: 1025, secure: false, connectionTimeoutMs: 5000 });

    await transport.verify?.();
    expect(verify).toHaveBeenCalledOnce();
  });

  it("verify() propagates a failure when the server is unreachable", async () => {
    verify.mockRejectedValue(new Error("ECONNREFUSED"));
    const transport = createSmtpTransport({ host: "localhost", port: 1025, secure: false, connectionTimeoutMs: 5000 });

    await expect(transport.verify?.()).rejects.toThrow("ECONNREFUSED");
  });

  it("close() delegates to the underlying transporter", async () => {
    const transport = createSmtpTransport({ host: "localhost", port: 1025, secure: false, connectionTimeoutMs: 5000 });
    await transport.close?.();
    expect(close).toHaveBeenCalledOnce();
  });
});
