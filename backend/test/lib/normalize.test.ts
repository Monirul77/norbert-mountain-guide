import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  checkboxField,
  collectIndexed,
  flexibleOption,
  optionalDateString,
  optionalEmail,
  optionalText,
  requiredEmail,
  requiredText,
} from "../../src/lib/normalize.js";

describe("checkboxField", () => {
  const schema = z.object({ box: checkboxField });

  it("treats an absent value as false", () => {
    expect(schema.parse({})).toEqual({ box: false });
  });

  it("treats null and undefined as false", () => {
    expect(schema.parse({ box: null })).toEqual({ box: false });
    expect(schema.parse({ box: undefined })).toEqual({ box: false });
  });

  it("passes booleans through", () => {
    expect(schema.parse({ box: true })).toEqual({ box: true });
    expect(schema.parse({ box: false })).toEqual({ box: false });
  });

  it("accepts the string spellings a form-encoded POST or hand-built JSON client sends", () => {
    expect(schema.parse({ box: "true" })).toEqual({ box: true });
    expect(schema.parse({ box: "on" })).toEqual({ box: true });
    expect(schema.parse({ box: "1" })).toEqual({ box: true });
    expect(schema.parse({ box: "TRUE" })).toEqual({ box: true });
    expect(schema.parse({ box: " on " })).toEqual({ box: true });
  });

  it("treats any other string as false rather than erroring", () => {
    expect(schema.parse({ box: "false" })).toEqual({ box: false });
    expect(schema.parse({ box: "off" })).toEqual({ box: false });
    expect(schema.parse({ box: "nonsense" })).toEqual({ box: false });
  });

  it("never fails validation regardless of input shape", () => {
    expect(() => schema.parse({ box: 0 })).not.toThrow();
    expect(() => schema.parse({ box: {} })).not.toThrow();
  });
});

describe("collectIndexed", () => {
  it("collects a fixed-length run of indexed fields in order", () => {
    const wire = { "ack-0": true, "ack-1": false, "ack-2": true, "ack-3": true };
    expect(collectIndexed(wire, "ack", 4)).toEqual([true, false, true, true]);
  });

  it("treats a missing index as false", () => {
    const wire = { "skill-0": true, "skill-2": true };
    expect(collectIndexed(wire, "skill", 5)).toEqual([true, false, true, false, false]);
  });

  it("coerces truthy/falsy non-boolean values", () => {
    const wire = { "x-0": "yes", "x-1": 0, "x-2": undefined };
    expect(collectIndexed(wire, "x", 3)).toEqual([true, false, false]);
  });

  it("does not reorder — position is meaningful", () => {
    const wire = { "ack-3": true, "ack-0": false, "ack-1": false, "ack-2": false };
    expect(collectIndexed(wire, "ack", 4)).toEqual([false, false, false, true]);
  });
});

describe("optionalText / requiredText", () => {
  it("optionalText allows an absent value", () => {
    const schema = z.object({ f: optionalText(10) });
    expect(schema.parse({})).toEqual({ f: undefined });
  });

  it("optionalText trims and enforces the max length", () => {
    const schema = z.object({ f: optionalText(5) });
    expect(schema.parse({ f: "  hi  " })).toEqual({ f: "hi" });
    expect(() => schema.parse({ f: "too long" })).toThrow();
  });

  it("optionalText treats a blank or whitespace-only value as absent", () => {
    const schema = z.object({ f: optionalText(10) });
    expect(schema.parse({ f: "" })).toEqual({ f: undefined });
    expect(schema.parse({ f: "   " })).toEqual({ f: undefined });
  });

  it("requiredText rejects an empty or whitespace-only value", () => {
    const schema = z.object({ f: requiredText(1, 50) });
    expect(() => schema.parse({ f: "" })).toThrow();
    expect(() => schema.parse({ f: "   " })).toThrow();
    expect(schema.parse({ f: "  Anna  " })).toEqual({ f: "Anna" });
  });
});

describe("flexibleOption", () => {
  it("accepts any string within the length cap, not a closed set", () => {
    const schema = z.object({ expedition: flexibleOption(120) });
    expect(schema.parse({ expedition: "Anything Goes" }).expedition).toBe("Anything Goes");
  });

  it("still enforces a sane length cap", () => {
    const schema = z.object({ expedition: flexibleOption(5) });
    expect(() => schema.parse({ expedition: "way too long" })).toThrow();
  });
});

describe("requiredEmail / optionalEmail", () => {
  it("requiredEmail trims and validates format", () => {
    const schema = z.object({ email: requiredEmail() });
    expect(schema.parse({ email: "  anna@example.at  " }).email).toBe("anna@example.at");
    expect(() => schema.parse({ email: "not-an-email" })).toThrow();
  });

  it("requiredEmail rejects a blank value", () => {
    const schema = z.object({ email: requiredEmail() });
    expect(() => schema.parse({ email: "" })).toThrow();
    expect(() => schema.parse({ email: "   " })).toThrow();
  });

  it("optionalEmail treats a blank value as absent, not invalid", () => {
    const schema = z.object({ email: optionalEmail() });
    expect(schema.parse({ email: "" })).toEqual({ email: undefined });
    expect(schema.parse({})).toEqual({ email: undefined });
  });

  it("optionalEmail still rejects a present, malformed value", () => {
    const schema = z.object({ email: optionalEmail() });
    expect(() => schema.parse({ email: "not-an-email" })).toThrow();
  });
});

describe("optionalDateString", () => {
  const schema = z.object({ d: optionalDateString() });

  it("accepts a YYYY-MM-DD date", () => {
    expect(schema.parse({ d: "2026-10-09" })).toEqual({ d: "2026-10-09" });
  });

  it("treats a blank value as absent", () => {
    expect(schema.parse({ d: "" })).toEqual({ d: undefined });
    expect(schema.parse({})).toEqual({ d: undefined });
  });

  it("rejects a malformed date", () => {
    expect(() => schema.parse({ d: "10/09/2026" })).toThrow();
    expect(() => schema.parse({ d: "not a date" })).toThrow();
  });
});
