/*
 * Optional, real Mailpit integration check: sends an actual message over SMTP
 * to localhost:1025 and confirms it arrived via Mailpit's HTTP API on 8025.
 *
 * Skips itself entirely when Mailpit isn't running (e.g. Docker isn't
 * available, or `docker compose up -d` hasn't been run) — this is the one
 * place in the suite that needs a real external process, so it degrades
 * gracefully rather than failing the whole run on an unrelated machine.
 */
import { connect } from "node:net";
import { describe, expect, it } from "vitest";

import { createSmtpTransport } from "../../../src/lib/email/transports/smtp.js";

const SMTP_PORT = 1025;
const API_BASE = "http://localhost:8025";

function probeMailpit(port: number, timeoutMs = 500): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host: "127.0.0.1", port, timeout: timeoutMs });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

const mailpitAvailable = await probeMailpit(SMTP_PORT);

describe.runIf(mailpitAvailable)("Mailpit integration (live)", () => {
  it("delivers a message that Mailpit's HTTP API can then retrieve", async () => {
    const marker = `phase3-${Date.now()}`;
    const transport = createSmtpTransport({
      host: "localhost",
      port: SMTP_PORT,
      secure: false,
      connectionTimeoutMs: 5000,
    });

    await transport.send({
      to: "guide@example.at",
      from: "no-reply@localhost",
      subject: `Mailpit check ${marker}`,
      text: `plain text body ${marker}`,
      html: `<p>html body ${marker}</p>`,
    });
    await transport.close?.();

    const response = await fetch(`${API_BASE}/api/v1/search?query=${encodeURIComponent(marker)}`);
    expect(response.ok).toBe(true);
    const body = (await response.json()) as { messages: { Subject: string }[] };
    expect(body.messages.some((m) => m.Subject.includes(marker))).toBe(true);
  }, 15_000);
});

describe.skipIf(mailpitAvailable)("Mailpit integration (skipped)", () => {
  it("is skipped because Mailpit is not reachable on localhost:1025", () => {
    expect(mailpitAvailable).toBe(false);
  });
});
