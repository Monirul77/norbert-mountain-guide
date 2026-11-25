/*
 * The admin list and detail endpoints: pagination, search, filters, sorting,
 * and the rule that personal origin data (IP, user agent) appears in a detail
 * view and never in a list row.
 *
 * The sort tests matter beyond ergonomics: `?sort=` is the one query value
 * that names a column, and it is resolved by map lookup rather than
 * interpolation. A rejection here is the observable half of that.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { auditLog } from "../../../src/db/schema.js";
import { MAX_PAGE_SIZE } from "../../../src/modules/admin/admin.schema.js";
import {
  adminEnv,
  buildTestApp,
  loginAsAdmin,
  type TestApp,
} from "../../helpers/buildTestApp.js";
import {
  dayIso,
  seedFeedback,
  seedRegistration,
  seedSkillAssessment,
} from "./seed.js";

let harness: TestApp;
let cookie: string;

beforeEach(async () => {
  harness = await buildTestApp(await adminEnv());
  cookie = await loginAsAdmin(harness.app);
});

afterEach(async () => {
  await harness.close();
});

function get(url: string) {
  return harness.app.inject({ method: "GET", url, headers: { cookie } });
}

async function body(url: string) {
  const response = await get(url);
  expect(response.statusCode, `${url} -> ${response.body}`).toBe(200);
  return response.json().data;
}

describe("pagination", () => {
  beforeEach(async () => {
    for (let i = 0; i < 30; i++) {
      await seedRegistration(harness, { name: `Person ${String(i).padStart(2, "0")}`, createdAt: dayIso(i) });
    }
  });

  it("defaults to a first page of 25 and reports the totals", async () => {
    const data = await body("/api/v1/admin/registrations");

    expect(data.items).toHaveLength(25);
    expect(data.page).toBe(1);
    expect(data.pageSize).toBe(25);
    expect(data.total).toBe(30);
    expect(data.totalPages).toBe(2);
  });

  it("serves the remainder on the second page, with no overlap", async () => {
    const first = await body("/api/v1/admin/registrations?pageSize=20");
    const second = await body("/api/v1/admin/registrations?pageSize=20&page=2");

    expect(first.items).toHaveLength(20);
    expect(second.items).toHaveLength(10);

    const ids = new Set([...first.items, ...second.items].map((item: { id: string }) => item.id));
    expect(ids.size).toBe(30);
  });

  it("returns an empty page rather than an error past the end", async () => {
    const data = await body("/api/v1/admin/registrations?page=99");
    expect(data.items).toEqual([]);
    expect(data.total).toBe(30);
  });

  /*
   * A hard cap, not a default. Without it one request could pull an entire
   * table into memory and into a single response.
   */
  it("refuses a pageSize above the cap", async () => {
    const response = await get(`/api/v1/admin/registrations?pageSize=${MAX_PAGE_SIZE + 1}`);

    expect(response.statusCode).toBe(400);
    expect(response.json().error.message).toMatch(/pageSize/);
  });

  it.each(["0", "-1", "abc"])("refuses the page value %o", async (value) => {
    expect((await get(`/api/v1/admin/registrations?page=${value}`)).statusCode).toBe(400);
  });
});

describe("sorting", () => {
  beforeEach(async () => {
    await seedRegistration(harness, { name: "Clara", createdAt: dayIso(2) });
    await seedRegistration(harness, { name: "Anton", createdAt: dayIso(0) });
    await seedRegistration(harness, { name: "Bernd", createdAt: dayIso(1) });
  });

  it("defaults to newest first", async () => {
    const data = await body("/api/v1/admin/registrations");
    expect(data.items.map((i: { name: string }) => i.name)).toEqual(["Clara", "Bernd", "Anton"]);
  });

  it("sorts by an allowlisted column in either direction", async () => {
    const ascending = await body("/api/v1/admin/registrations?sort=name&dir=asc");
    const descending = await body("/api/v1/admin/registrations?sort=name&dir=desc");

    expect(ascending.items.map((i: { name: string }) => i.name)).toEqual([
      "Anton",
      "Bernd",
      "Clara",
    ]);
    expect(descending.items.map((i: { name: string }) => i.name)).toEqual([
      "Clara",
      "Bernd",
      "Anton",
    ]);
  });

  it.each([
    "submissionIp",
    "userAgent",
    "id",
    "(select 1)",
    "name; drop table registrations",
  ])("refuses the sort value %o and names what is allowed", async (value) => {
    const response = await get(`/api/v1/admin/registrations?sort=${encodeURIComponent(value)}`);

    expect(response.statusCode).toBe(400);
    expect(response.json().error.message).toMatch(/not a sortable field/);
    expect(response.json().error.message).toMatch(/createdAt/);
  });

  it("leaves the table intact after an injection-shaped sort value", async () => {
    await get("/api/v1/admin/registrations?sort=name%3B%20drop%20table%20registrations");
    expect((await body("/api/v1/admin/registrations")).total).toBe(3);
  });

  it("refuses an unknown direction", async () => {
    expect((await get("/api/v1/admin/registrations?dir=sideways")).statusCode).toBe(400);
  });
});

describe("search", () => {
  beforeEach(async () => {
    await seedRegistration(harness, { name: "Anna Berger", email: "anna@example.at" });
    await seedRegistration(harness, { name: "Felix Huber", email: "felix@example.at" });
    await seedRegistration(harness, { name: "Mara Stein", email: "mara@elsewhere.at", expedition: "Ortler" });
  });

  it("matches on any searchable column, case-insensitively", async () => {
    expect((await body("/api/v1/admin/registrations?q=berger")).total).toBe(1);
    expect((await body("/api/v1/admin/registrations?q=example.at")).total).toBe(2);
    expect((await body("/api/v1/admin/registrations?q=ortler")).total).toBe(1);
  });

  it("returns nothing for a term that matches nothing", async () => {
    expect((await body("/api/v1/admin/registrations?q=nobody")).total).toBe(0);
  });

  it("treats LIKE's own wildcards as literal characters", async () => {
    await seedRegistration(harness, { name: "100% committed" });

    // Without an ESCAPE clause these would match every row instead of one.
    expect((await body("/api/v1/admin/registrations?q=%25")).total).toBe(1);
    expect((await body("/api/v1/admin/registrations?q=_")).total).toBe(0);
  });

  it("ignores a blank term", async () => {
    expect((await body("/api/v1/admin/registrations?q=%20%20")).total).toBe(3);
  });
});

describe("date filtering", () => {
  beforeEach(async () => {
    await seedRegistration(harness, { name: "First", createdAt: dayIso(0, 0) });
    await seedRegistration(harness, { name: "Middle", createdAt: dayIso(1, 12) });
    await seedRegistration(harness, { name: "Last", createdAt: dayIso(2, 23) });
  });

  it("includes both bounds in full, whatever time of day", async () => {
    const data = await body("/api/v1/admin/registrations?from=2026-10-01&to=2026-10-03");
    expect(data.total).toBe(3);
  });

  it("narrows to a single day", async () => {
    const data = await body("/api/v1/admin/registrations?from=2026-10-02&to=2026-10-02");
    expect(data.items.map((i: { name: string }) => i.name)).toEqual(["Middle"]);
  });

  it("accepts an open-ended range", async () => {
    expect((await body("/api/v1/admin/registrations?from=2026-10-02")).total).toBe(2);
    expect((await body("/api/v1/admin/registrations?to=2026-10-02")).total).toBe(2);
  });

  it.each(["01-10-2026", "2026-10", "yesterday"])("refuses the date %o", async (value) => {
    expect((await get(`/api/v1/admin/registrations?from=${value}`)).statusCode).toBe(400);
  });
});

describe("personal origin data", () => {
  /*
   * submission_ip and user_agent are personal data. A detail view is a
   * deliberate request for one record; a list would spray them across every
   * row of every page.
   */
  it("is absent from list rows and present in a detail view", async () => {
    const seeded = await seedRegistration(harness);

    const list = await body("/api/v1/admin/registrations");
    expect(JSON.stringify(list)).not.toContain("203.0.113.9");
    expect(list.items[0].origin).toBeUndefined();

    const detail = await body(`/api/v1/admin/registrations/${seeded.id}`);
    expect(detail.origin).toEqual({
      submissionIp: "203.0.113.9",
      userAgent: "vitest/registration",
    });
  });

  it("carries the long free-text field on the detail view only", async () => {
    const seeded = await seedRegistration(harness, { message: "a long note" });

    const list = await body("/api/v1/admin/registrations");
    expect(list.items[0].message).toBeUndefined();

    expect((await body(`/api/v1/admin/registrations/${seeded.id}`)).message).toBe("a long note");
  });
});

describe("detail lookups", () => {
  it.each([
    ["registrations", async () => (await seedRegistration(harness)).id],
    ["feedback", async () => (await seedFeedback(harness)).id],
    ["skill-assessments", async () => (await seedSkillAssessment(harness)).id],
  ])("serves one %s record by id", async (path, seed) => {
    const id = await seed();
    const detail = await body(`/api/v1/admin/${path}/${id}`);
    expect(detail.id).toBe(id);
  });

  it("answers 404 for an id that exists nowhere", async () => {
    const response = await get("/api/v1/admin/registrations/00000000-0000-4000-8000-000000000000");
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe("NOT_FOUND");
  });

  // A malformed id gets the same answer as a missing one, so the shape of a
  // valid id is not something to probe for.
  it.each(["not-a-uuid", "1", "../../etc/passwd"])("answers 404 for the id %o", async (id) => {
    const response = await get(`/api/v1/admin/registrations/${encodeURIComponent(id)}`);
    expect(response.statusCode).toBe(404);
  });

  it("writes no audit row for an ordinary submission detail view", async () => {
    const id = (await seedRegistration(harness)).id;
    await body(`/api/v1/admin/registrations/${id}`);

    const rows = await harness.database.db.select().from(auditLog);
    // Only the sign-in from beforeEach.
    expect(rows.map((r) => r.action)).toEqual(["admin_login"]);
  });
});

describe("feedback filters", () => {
  beforeEach(async () => {
    await seedFeedback(harness, { name: "Consented, unpublished", testimonialConsent: true, published: false, rating: "5" });
    await seedFeedback(harness, { name: "Consented, published", testimonialConsent: true, published: true, rating: "4" });
    await seedFeedback(harness, { name: "No consent", testimonialConsent: false, published: false, rating: "3" });
  });

  it("filters on testimonial consent and published state independently", async () => {
    expect((await body("/api/v1/admin/feedback?testimonialConsent=true")).total).toBe(2);
    expect((await body("/api/v1/admin/feedback?published=true")).total).toBe(1);
    expect(
      (await body("/api/v1/admin/feedback?testimonialConsent=true&published=false")).total,
    ).toBe(1);
  });

  it("filters on rating", async () => {
    expect((await body("/api/v1/admin/feedback?rating=5")).total).toBe(1);
    expect((await body("/api/v1/admin/feedback?rating=1")).total).toBe(0);
  });

  it("refuses a non-boolean filter value", async () => {
    expect((await get("/api/v1/admin/feedback?published=maybe")).statusCode).toBe(400);
  });
});

describe("registration consent filter", () => {
  it("separates the two", async () => {
    await seedRegistration(harness, { contactConsent: true });
    await seedRegistration(harness, { contactConsent: false });

    expect((await body("/api/v1/admin/registrations?consent=true")).total).toBe(1);
    expect((await body("/api/v1/admin/registrations?consent=false")).total).toBe(1);
    expect((await body("/api/v1/admin/registrations")).total).toBe(2);
  });
});

describe("skill assessments", () => {
  /*
   * The labels are a snapshot taken at submission time, so the detail view
   * pairs each answer with the wording actually consented to rather than
   * with today's list.
   */
  it("pairs each answer with the label as worded when it was submitted", async () => {
    const seeded = await seedSkillAssessment(harness, {
      skills: [true, false],
      skillsLabels: ["Crampons", "Ice axe"],
    });

    const detail = await body(`/api/v1/admin/skill-assessments/${seeded.id}`);

    expect(detail.skills).toEqual([
      { label: "Crampons", checked: true },
      { label: "Ice axe", checked: false },
    ]);
  });
});

describe("the audit log endpoint", () => {
  it("lists the entries the portal itself wrote", async () => {
    const data = await body("/api/v1/admin/audit");

    expect(data.total).toBe(1);
    expect(data.items[0].action).toBe("admin_login");
    expect(data.items[0].actor).toBe("admin");
  });

  it("filters by action", async () => {
    expect((await body("/api/v1/admin/audit?action=admin_login")).total).toBe(1);
    expect((await body("/api/v1/admin/audit?action=erase_medical")).total).toBe(0);
  });

  it("paginates and sorts like the other lists", async () => {
    const data = await body("/api/v1/admin/audit?pageSize=1&sort=at&dir=asc");
    expect(data.items).toHaveLength(1);
    expect(data.pageSize).toBe(1);
  });
});

describe("GET /stats", () => {
  it("counts every table, the recent window, and what needs attention", async () => {
    await seedRegistration(harness, { createdAt: new Date().toISOString() });
    await seedRegistration(harness, { createdAt: "2020-01-01T00:00:00.000Z" });
    await seedFeedback(harness, { testimonialConsent: true, published: false });
    await seedFeedback(harness, { testimonialConsent: false, published: false });
    await seedSkillAssessment(harness);

    const data = await body("/api/v1/admin/stats");

    expect(data.counts).toMatchObject({
      registrations: 2,
      feedback: 2,
      skillAssessments: 1,
      waivers: 0,
    });
    expect(data.lastSevenDays.registrations).toBe(1);
    expect(data.attention.pendingTestimonials).toBe(1);
  });

  it("returns a merged, newest-first activity feed capped at ten", async () => {
    for (let i = 0; i < 8; i++) await seedRegistration(harness, { createdAt: dayIso(i) });
    for (let i = 0; i < 8; i++) await seedFeedback(harness, { createdAt: dayIso(i) });

    const data = await body("/api/v1/admin/stats");

    expect(data.recent).toHaveLength(10);
    const timestamps = data.recent.map((entry: { at: string }) => entry.at);
    expect([...timestamps].sort().reverse()).toEqual(timestamps);
    expect(new Set(data.recent.map((e: { type: string }) => e.type))).toEqual(
      new Set(["registration", "feedback"]),
    );
  });

  it("writes no audit row", async () => {
    await body("/api/v1/admin/stats");
    expect(
      (await harness.database.db
        .select()
        .from(auditLog)
        )
        .map((r) => r.action),
    ).toEqual(["admin_login"]);
  });
});
