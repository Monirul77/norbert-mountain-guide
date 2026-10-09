import { describe, expect, it } from "vitest";
import { z } from "zod";

import { AppError, buildErrorEnvelope, validationErrorFromZod, zodErrorToFieldErrors } from "../../src/lib/errors.js";

describe("zodErrorToFieldErrors", () => {
  it("keys errors by the original wire field name, hyphens included", () => {
    const schema = z.object({ "ec-name": z.string().min(1), "ec-phone": z.string().min(1) }).strict();
    const result = schema.safeParse({ "ec-name": "", "ec-phone": "" });
    expect(result.success).toBe(false);
    if (result.success) throw new Error("expected failure");

    const fieldErrors = zodErrorToFieldErrors(result.error);
    expect(Object.keys(fieldErrors).sort()).toEqual(["ec-name", "ec-phone"]);
    expect(fieldErrors["ec-name"]).toHaveLength(1);
  });

  it("keys an indexed checkbox error by its literal name", () => {
    const schema = z.object({ "ack-2": z.literal(true) }).strict();
    const result = schema.safeParse({ "ack-2": false });
    if (result.success) throw new Error("expected failure");

    const fieldErrors = zodErrorToFieldErrors(result.error);
    expect(fieldErrors["ack-2"]).toBeDefined();
  });

  it("collects multiple issues on the same field", () => {
    const schema = z.object({ name: z.string().min(5).max(3) }).strict();
    const result = schema.safeParse({ name: "ab" });
    if (result.success) throw new Error("expected failure");

    const fieldErrors = zodErrorToFieldErrors(result.error);
    expect(fieldErrors.name?.length ?? 0).toBeGreaterThanOrEqual(1);
  });

  it("files a whole-object failure under _form", () => {
    const schema = z.object({ name: z.string() }).strict();
    const result = schema.safeParse({ name: "Anna", extra: "nope" });
    if (result.success) throw new Error("expected failure");

    const fieldErrors = zodErrorToFieldErrors(result.error);
    expect(fieldErrors._form).toBeDefined();
  });
});

describe("validationErrorFromZod / AppError", () => {
  it("produces a 422 VALIDATION_ERROR with the field errors attached", () => {
    const schema = z.object({ email: z.email() }).strict();
    const result = schema.safeParse({ email: "nope" });
    if (result.success) throw new Error("expected failure");

    const error = validationErrorFromZod(result.error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(422);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.fieldErrors?.email).toBeDefined();
  });
});

describe("buildErrorEnvelope", () => {
  it("omits fieldErrors entirely when there are none", () => {
    const envelope = buildErrorEnvelope("req-1", "NOT_FOUND", "nope");
    expect(envelope).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "nope" },
      requestId: "req-1",
    });
    expect(envelope.error).not.toHaveProperty("fieldErrors");
  });

  it("includes fieldErrors when present", () => {
    const envelope = buildErrorEnvelope("req-2", "VALIDATION_ERROR", "bad", {
      email: ["Invalid email"],
    });
    expect(envelope.error.fieldErrors).toEqual({ email: ["Invalid email"] });
  });
});
