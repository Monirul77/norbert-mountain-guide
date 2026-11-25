/*
 * The portal's one write endpoint: publishing and unpublishing a testimonial.
 *
 * Three things here are rules rather than preferences, and each has its own
 * test: consent is enforced in the backend where it cannot be skipped, a
 * redundant request writes no audit row (`audit_log` forbids DELETE, so one
 * row per toggle press would be permanent), and the cross-site checks apply
 * in full because this changes state.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import { auditLog, feedbackSubmissions } from "../../../src/db/schema.js";
import {
  ADMIN_HEADERS,
  adminEnv,
  buildTestApp,
  loginAsAdmin,
  type TestApp,
} from "../../helpers/buildTestApp.js";
import { seedFeedback } from "./seed.js";

let harness: TestApp;
let cookie: string;

beforeEach(async () => {
  harness = await buildTestApp(await adminEnv());
  cookie = await loginAsAdmin(harness.app);
});

afterEach(async () => {
  await harness.close();
});

function patch(id: string, payload: unknown, headers: Record<string, string> = {}) {
  return harness.app.inject({
    method: "PATCH",
    url: `/api/v1/admin/feedback/${id}/published`,
    headers: { ...ADMIN_HEADERS, cookie, ...headers },
    payload: payload as Record<string, unknown>,
  });
}

async function storedRow(id: string) {
  return (await harness.database.db
    .select()
    .from(feedbackSubmissions)
    .where(eq(feedbackSubmissions.id, id))
    .limit(1))[0];
}

async function auditActions() {
  return (await harness.database.db
    .select()
    .from(auditLog)
    )
    .map((row) => row.action);
}

describe("publishing a consented testimonial", () => {
  it("flips the column and reports the new state", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: true, published: false });

    const response = await patch(seeded.id, { published: true });

    expect(response.statusCode).toBe(200);
    expect(response.json().data).toEqual({ id: seeded.id, published: true, changed: true });
    expect((await storedRow(seeded.id))?.published).toBe(true);
  });

  it("writes a publish_testimonial audit row naming the record", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: true, published: false });

    await patch(seeded.id, { published: true });

    const rows = await harness.database.db
      .select()
      .from(auditLog)
      .where(eq(auditLog.action, "publish_testimonial"));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.tableName).toBe("feedback_submissions");
    expect(rows[0]?.recordId).toBe(seeded.id);
    expect(rows[0]?.actor).toBe("admin");
    expect(rows[0]?.reason).toMatch(/^admin portal, session /);
  });

  it("shows up in the list endpoint's published filter", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: true, published: false });

    const before = await harness.app.inject({
      method: "GET",
      url: "/api/v1/admin/feedback?published=true",
      headers: { cookie },
    });
    expect(before.json().data.total).toBe(0);

    await patch(seeded.id, { published: true });

    const after = await harness.app.inject({
      method: "GET",
      url: "/api/v1/admin/feedback?published=true",
      headers: { cookie },
    });
    expect(after.json().data.total).toBe(1);
  });
});

describe("unpublishing", () => {
  it("flips it back and audits it as its own action", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: true, published: true });

    const response = await patch(seeded.id, { published: false });

    expect(response.statusCode).toBe(200);
    expect((await storedRow(seeded.id))?.published).toBe(false);
    expect(await auditActions()).toEqual(["admin_login", "unpublish_testimonial"]);
  });

  /*
   * Asymmetric on purpose. Requiring consent to take something DOWN would
   * mean a row that somehow went live without it could never be removed,
   * which is precisely backwards.
   */
  it("is allowed even when the row carries no consent", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: false, published: true });

    const response = await patch(seeded.id, { published: false });

    expect(response.statusCode).toBe(200);
    expect((await storedRow(seeded.id))?.published).toBe(false);
  });
});

describe("consent", () => {
  it("refuses to publish feedback submitted without it", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: false, published: false });

    const response = await patch(seeded.id, { published: true });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
    expect(response.json().error.message).toMatch(/permission to publish/i);
  });

  it("changes nothing and audits nothing when it refuses", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: false, published: false });

    await patch(seeded.id, { published: true });

    expect((await storedRow(seeded.id))?.published).toBe(false);
    expect(await auditActions()).toEqual(["admin_login"]);
  });
});

describe("redundant requests", () => {
  /*
   * audit_log forbids DELETE, so a row per request would let a stuck toggle
   * grow the database permanently.
   */
  it("report no change and write no audit row", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: true, published: false });

    await patch(seeded.id, { published: true });
    const second = await patch(seeded.id, { published: true });
    const third = await patch(seeded.id, { published: true });

    expect(second.json().data.changed).toBe(false);
    expect(third.json().data.changed).toBe(false);
    expect(await auditActions()).toEqual(["admin_login", "publish_testimonial"]);
  });

  it("still report the current state", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: true, published: false });

    const response = await patch(seeded.id, { published: false });

    expect(response.statusCode).toBe(200);
    expect(response.json().data).toEqual({ id: seeded.id, published: false, changed: false });
  });
});

describe("the body", () => {
  it.each([
    ["an empty object", {}],
    ["a string instead of a boolean", { published: "true" }],
    ["a stray extra key", { published: true, publish: true }],
    ["a misspelled key", { publish: true }],
    ["an array", []],
  ])("refuses %s", async (_label, payload) => {
    const seeded = await seedFeedback(harness, { testimonialConsent: true, published: false });

    const response = await patch(seeded.id, payload);

    expect(response.statusCode).toBe(400);
    expect((await storedRow(seeded.id))?.published).toBe(false);
  });
});

describe("the cross-site checks", () => {
  it.each([
    ["no Origin header", { origin: undefined }],
    ["a foreign Origin", { origin: "https://evil.example" }],
    ["the public site's own allowed origin", { origin: "http://localhost:3000" }],
    ["no X-Admin-Request header", { "x-admin-request": undefined }],
  ])("reject a write with %s", async (_label, override) => {
    const seeded = await seedFeedback(harness, { testimonialConsent: true, published: false });

    const headers: Record<string, string> = { ...ADMIN_HEADERS, cookie };
    for (const [key, value] of Object.entries(override)) {
      if (value === undefined) delete headers[key];
      else headers[key] = value;
    }

    const response = await harness.app.inject({
      method: "PATCH",
      url: `/api/v1/admin/feedback/${seeded.id}/published`,
      headers,
      payload: { published: true },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("FORBIDDEN");
    expect((await storedRow(seeded.id))?.published).toBe(false);
  });

  it("rejects before looking the record up at all", async () => {
    const response = await harness.app.inject({
      method: "PATCH",
      url: "/api/v1/admin/feedback/not-a-uuid/published",
      headers: { cookie, "x-admin-request": "1" },
      payload: { published: true },
    });

    // 403, not 404: the cross-site check runs first, so a cross-origin page
    // learns nothing about which ids exist.
    expect(response.statusCode).toBe(403);
  });
});

describe("authorization", () => {
  it("refuses without a session, before any state changes", async () => {
    const seeded = await seedFeedback(harness, { testimonialConsent: true, published: false });

    const response = await harness.app.inject({
      method: "PATCH",
      url: `/api/v1/admin/feedback/${seeded.id}/published`,
      headers: ADMIN_HEADERS,
      payload: { published: true },
    });

    expect(response.statusCode).toBe(401);
    expect((await storedRow(seeded.id))?.published).toBe(false);
  });
});

describe("addressing", () => {
  it("answers 404 for an id that exists nowhere", async () => {
    const response = await patch("00000000-0000-4000-8000-000000000000", { published: true });
    expect(response.statusCode).toBe(404);
  });

  it("answers 404 for a malformed id", async () => {
    expect((await patch("not-a-uuid", { published: true })).statusCode).toBe(404);
  });

  it("is not reachable by a safe method", async () => {
    const seeded = await seedFeedback(harness);

    const response = await harness.app.inject({
      method: "GET",
      url: `/api/v1/admin/feedback/${seeded.id}/published`,
      headers: { cookie },
    });

    expect(response.statusCode).toBe(404);
  });
});

/*
 * The plan is explicit that there is no waiver edit or delete. The
 * append-only triggers would abort both anyway; this pins that no endpoint
 * was quietly added that pretends otherwise.
 */
describe("the portal exposes no other write", () => {
  it.each(["POST", "PATCH", "PUT", "DELETE"] as const)(
    "has no %s route on a waiver",
    async (method) => {
      const response = await harness.app.inject({
        method,
        url: "/api/v1/admin/waivers/00000000-0000-4000-8000-000000000000",
        headers: { ...ADMIN_HEADERS, cookie },
        payload: {},
      });

      expect(response.statusCode).toBe(404);
    },
  );

  it("registers the content write routes in the admin tree", async () => {
    const tree = harness.app.printRoutes({ commonPrefix: false });

    const mutating = tree.split("\n").filter((line) => /\((?:[A-Z, ]*)(POST|PATCH|PUT|DELETE)/.test(line));

    expect(mutating.length).toBeGreaterThan(3);
    expect(tree).toContain("content/stories");
    expect(tree).toContain("content/expeditions");
    expect(tree).toContain("content/journey-reports");
  });
});
