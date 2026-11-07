import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  ADMIN_HEADERS,
  adminEnv,
  buildTestApp,
  loginAsAdmin,
  type TestApp,
} from "../../helpers/buildTestApp.js";

let harness: TestApp;
let cookie: string;

beforeEach(async () => {
  harness = await buildTestApp(await adminEnv());
  cookie = await loginAsAdmin(harness.app);
});

afterEach(async () => {
  await harness.close();
});

function adminRequest(method: "GET" | "POST" | "PATCH" | "DELETE", url: string, payload?: unknown) {
  return harness.app.inject({
    method,
    url,
    headers: { ...ADMIN_HEADERS, cookie },
    ...(payload === undefined ? {} : { payload: payload as Record<string, unknown> }),
  });
}

describe("admin content management", () => {
  it("creates and updates content with JSON fields, then exposes published data", async () => {
    const expedition = await adminRequest("POST", "/api/v1/admin/content/expeditions", {
      id: "local-content-test",
      title: "Local content test",
      region: "Alps",
      status: "published",
    });
    expect(expedition.statusCode).toBe(200);

    const story = await adminRequest("POST", "/api/v1/admin/content/stories", {
      id: "local-story-test",
      titleEn: "Local story",
      titleDe: "Lokale Geschichte",
      status: "published",
      relatedJourneyId: "local-content-test",
      sectionsEn: [{ heading: "Day one", paragraphs: ["A clear morning."] }],
    });
    expect(story.statusCode).toBe(200);

    const update = await adminRequest("PATCH", "/api/v1/admin/content/stories/local-story-test", {
      sectionsEn: [{ heading: "Day two", paragraphs: ["Updated text."] }],
    });
    expect(update.statusCode).toBe(200);

    const publicResponse = await harness.app.inject({
      method: "GET",
      url: "/api/v1/content/stories/local-story-test",
    });
    expect(publicResponse.statusCode).toBe(200);
    expect(publicResponse.json().data.sectionsEn).toEqual([
      { heading: "Day two", paragraphs: ["Updated text."] },
    ]);
  });

  it("archives content without exposing it through the public endpoint", async () => {
    await adminRequest("POST", "/api/v1/admin/content/expeditions", {
      id: "local-archive-test",
      title: "Archive test",
      region: "Alps",
      status: "published",
    });

    const archived = await adminRequest(
      "DELETE",
      "/api/v1/admin/content/expeditions/local-archive-test",
    );
    expect(archived.statusCode).toBe(200);

    const publicResponse = await harness.app.inject({
      method: "GET",
      url: "/api/v1/content/expeditions/local-archive-test",
    });
    expect(publicResponse.statusCode).toBe(404);
  });
});
