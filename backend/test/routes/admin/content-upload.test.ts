import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  ADMIN_HEADERS,
  adminEnv,
  buildTestApp,
  loginAsAdmin,
  type TestApp,
} from "../../helpers/buildTestApp.js";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lS8AAAAASUVORK5CYII=",
  "base64",
);

let harness: TestApp;
let cookie: string;
let uploadDir: string;

beforeEach(async () => {
  uploadDir = await mkdtemp(join(tmpdir(), "nmg-content-images-"));
  harness = await buildTestApp(await adminEnv(), { contentUploadDir: uploadDir });
  cookie = await loginAsAdmin(harness.app);
});

afterEach(async () => {
  await harness.close();
  await rm(uploadDir, { recursive: true, force: true });
});

function multipartPayload(
  filename: string,
  contentType: string,
  contents: Buffer,
): { boundary: string; payload: Buffer } {
  const boundary = "nmg-test-boundary";
  return {
    boundary,
    payload: Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`,
      ),
      contents,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]),
  };
}

describe("content image uploads", () => {
  it("accepts a real image, stores it under a generated name and serves it", async () => {
    const form = multipartPayload("mountain.png", "image/png", PNG_1X1);
    const uploaded = await harness.app.inject({
      method: "POST",
      url: "/api/v1/admin/content/images",
      headers: {
        ...ADMIN_HEADERS,
        cookie,
        "content-type": `multipart/form-data; boundary=${form.boundary}`,
      },
      payload: form.payload,
    });

    expect(uploaded.statusCode).toBe(200);
    const imagePath = uploaded.json().data.image as string;
    expect(imagePath).toMatch(/^\/uploads\/[0-9a-f-]+\.png$/);

    const image = await harness.app.inject({ method: "GET", url: imagePath });
    expect(image.statusCode).toBe(200);
    expect(image.headers["content-type"]).toContain("image/png");
    expect(image.rawPayload).toEqual(PNG_1X1);
  });

  it("rejects SVG and other non-raster uploads", async () => {
    const form = multipartPayload(
      "unsafe.svg",
      "image/svg+xml",
      Buffer.from("<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>"),
    );
    const response = await harness.app.inject({
      method: "POST",
      url: "/api/v1/admin/content/images",
      headers: {
        ...ADMIN_HEADERS,
        cookie,
        "content-type": `multipart/form-data; boundary=${form.boundary}`,
      },
      payload: form.payload,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.message).toMatch(/JPEG, PNG, and WebP/);
  });
});
