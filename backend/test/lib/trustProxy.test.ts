/*
 * TRUST_PROXY: what the configuration accepts, and what each accepted value
 * actually resolves `request.ip` to.
 *
 * `request.ip` decides which bucket the rate limiter counts against and what
 * `waivers.submission_ip` records into an immutable, legally material column,
 * so the two spellings that look reasonable but are not — a hop count and a
 * blanket `true` — are pinned here as rejections rather than left to be
 * rediscovered.
 *
 * SCOPE, deliberately stated: the behaviour tests forge `X-Forwarded-For` and
 * the socket peer address locally. They establish the contract between this
 * configuration and Fastify/`proxy-addr` at the version installed. They prove
 * NOTHING about what a given hosting provider actually places in that header —
 * whether the chain ends at the real client or at a CDN edge address has to be
 * observed against the deployment itself.
 */
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../../src/app.js";
import { parseEnv } from "../../src/config/env.js";
import { type DatabaseHandle } from "../../src/db/client.js";
import { TEST_DATABASE_URL, openTestDatabase } from "../helpers/testDatabase.js";

/** A private address, standing in for the proxy that fronts the service. */
const PROXY = "10.201.0.7";
/** The address a fronting proxy would append for the real caller. */
const CLIENT = "203.0.113.9";
/** What a client might inject into X-Forwarded-For to impersonate someone. */
const SPOOF = "1.2.3.4";

const RECOMMENDED = "loopback, linklocal, uniquelocal";

function envWith(trustProxy?: string) {
  return parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "info",
    CORS_ALLOWED_ORIGINS: "http://localhost:3000",
    DATABASE_URL: TEST_DATABASE_URL,
    ...(trustProxy === undefined ? {} : { TRUST_PROXY: trustProxy }),
  });
}

function expectRejected(trustProxy: string): string {
  let message = "";
  try {
    envWith(trustProxy);
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  expect(message, `TRUST_PROXY=${trustProxy} should have been rejected`).toContain("TRUST_PROXY");
  return message;
}

describe("TRUST_PROXY configuration", () => {
  it("defaults to false, trusting no proxy", () => {
    expect(envWith().TRUST_PROXY).toBe(false);
  });

  it.each(["false", "no", ""])("treats %o as disabled", (value) => {
    expect(envWith(value).TRUST_PROXY).toBe(false);
  });

  it("accepts the range presets and normalizes spacing", () => {
    expect(envWith("loopback,linklocal , uniquelocal").TRUST_PROXY).toBe(RECOMMENDED);
  });

  it("accepts an explicit IP/CIDR allowlist, v4 and v6", () => {
    expect(envWith("10.0.0.0/8, 192.168.1.1, fd00::/8, ::1").TRUST_PROXY).toBe(
      "10.0.0.0/8, 192.168.1.1, fd00::/8, ::1",
    );
  });

  // The whole reason this is not a boolean any more.
  it.each(["1", "0", "2", "10"])(
    "rejects the hop count %o, explaining it would silently behave like false",
    (value) => {
      expect(expectRejected(value)).toMatch(/hop count|trust nothing/i);
    },
  );

  it.each(["true", "yes", "TRUE"])("rejects blanket trust %o as spoofable", (value) => {
    expect(expectRejected(value)).toMatch(/spoof|every hop/i);
  });

  it.each(["elsewhere", "10.0.0.0/99", "999.1.1.1", "10.0.0.0/8/8"])(
    "rejects %o as neither a preset nor an IP/CIDR",
    (value) => {
      expect(expectRejected(value)).toMatch(/preset|CIDR/i);
    },
  );

  it("names the offending entry when only one item in a list is bad", () => {
    expect(expectRejected("loopback, nonsense, uniquelocal")).toContain("nonsense");
  });
});

/*
 * Behaviour, driven through the REAL buildApp() rather than a bare Fastify
 * instance, so the assertion covers the configuration as the application
 * actually consumes it. `request.ip` is read back out of the app's own request
 * log line, which src/app.ts's serializer emits as `remoteAddress`.
 */
let app: FastifyInstance | undefined;
let database: DatabaseHandle | undefined;

afterEach(async () => {
  await app?.close();
  await database?.close();
  app = undefined;
  database = undefined;
});

async function resolveIp(trustProxy: string | undefined, xff: string, peer: string) {
  const chunks: Buffer[] = [];
  const sink = new PassThrough();
  sink.on("data", (chunk: Buffer) => chunks.push(chunk));

  database = await openTestDatabase();
  app = await buildApp({
    env: envWith(trustProxy),
    database,
    migrate: true,
    loggerStream: sink,
  });

  await app.inject({
    method: "GET",
    url: "/healthz",
    headers: { "x-forwarded-for": xff },
    remoteAddress: peer,
  });

  await new Promise((resolve) => setImmediate(resolve));

  const lines = Buffer.concat(chunks)
    .toString("utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { req?: { remoteAddress?: string } });

  const logged = lines.find((line) => line.req?.remoteAddress)?.req?.remoteAddress;
  expect(logged, "expected a request log line carrying remoteAddress").toBeDefined();
  return logged as string;
}

describe("TRUST_PROXY behaviour through the real app", () => {
  it("records the proxy, not the caller, when disabled — today's single-bucket bug", async () => {
    expect(await resolveIp("false", CLIENT, PROXY)).toBe(PROXY);
  });

  it("resolves the real client behind one proxy", async () => {
    expect(await resolveIp(RECOMMENDED, CLIENT, PROXY)).toBe(CLIENT);
  });

  it("ignores a client-injected public address", async () => {
    expect(await resolveIp(RECOMMENDED, `${SPOOF}, ${CLIENT}`, PROXY)).toBe(CLIENT);
  });

  it("ignores a client-injected private address", async () => {
    expect(await resolveIp(RECOMMENDED, `${SPOOF}, 10.0.0.5, ${CLIENT}`, PROXY)).toBe(CLIENT);
  });

  // A fixed hop count would resolve to the internal hop here; a range list does not.
  it("still resolves the client when a second internal hop appears", async () => {
    expect(await resolveIp(RECOMMENDED, `${CLIENT}, 10.201.0.99`, PROXY)).toBe(CLIENT);
  });

  it("ignores X-Forwarded-For entirely when the peer is public", async () => {
    expect(await resolveIp(RECOMMENDED, SPOOF, "198.51.100.50")).toBe("198.51.100.50");
  });

  it("falls back to the peer when no X-Forwarded-For is present", async () => {
    expect(await resolveIp(RECOMMENDED, "", PROXY)).toBe(PROXY);
  });

  it("handles an IPv6-mapped IPv4 peer", async () => {
    expect(await resolveIp(RECOMMENDED, CLIENT, `::ffff:${PROXY}`)).toBe(CLIENT);
  });

  it("handles an IPv6 unique-local peer and an IPv6 client", async () => {
    expect(await resolveIp(RECOMMENDED, "2001:db8::99", "fd00:1234::7")).toBe("2001:db8::99");
  });

  it("honours an explicit CIDR allowlist, and ignores a peer outside it", async () => {
    expect(await resolveIp("10.201.0.0/24", CLIENT, PROXY)).toBe(CLIENT);
    expect(await resolveIp("10.201.0.0/24", CLIENT, "172.16.0.9")).toBe("172.16.0.9");
  });
});
