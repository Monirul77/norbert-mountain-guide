import { describe, expect, it } from "vitest";

import { AppError } from "../../src/lib/errors.js";
import { parseRegistration, registrationWireSchema } from "../../src/modules/registration/registration.schema.js";

const validBody = {
  name: "Anna Berger",
  email: "anna@example.at",
  phone: "+43 660 1234567",
  expedition: "Mont Blanc",
  dates: "Late February 2026",
  group: "2 people",
  experience: "Some experience",
  message: "Looking forward to it.",
  consent: true,
};

describe("registrationWireSchema — valid", () => {
  it("accepts a fully filled-in submission", () => {
    const result = registrationWireSchema.safeParse(validBody);
    expect(result.success).toBe(true);
  });

  it("accepts the minimum: just the two required fields", () => {
    const result = registrationWireSchema.safeParse({ name: "Anna", email: "anna@example.at" });
    expect(result.success).toBe(true);
  });

  it("defaults consent to false when the checkbox is unticked (absent)", () => {
    const result = registrationWireSchema.parse({ name: "Anna", email: "anna@example.at" });
    expect(result.consent).toBe(false);
  });

  it("accepts an expedition title not in the known list — the field is deliberately flexible", () => {
    const result = registrationWireSchema.safeParse({
      ...validBody,
      expedition: "A Brand New Expedition Not Yet On The Site",
    });
    expect(result.success).toBe(true);
  });

  it("accepts the 'Undecided / need advice' fallback option", () => {
    const result = registrationWireSchema.safeParse({ ...validBody, expedition: "Undecided / need advice" });
    expect(result.success).toBe(true);
  });

  it("accepts every group-size option, en-dash included", () => {
    for (const group of ["Just me", "2 people", "3–4 people", "5 or more"]) {
      expect(registrationWireSchema.safeParse({ ...validBody, group }).success).toBe(true);
    }
  });
});

describe("registrationWireSchema — invalid", () => {
  it("rejects a missing name", () => {
    const result = registrationWireSchema.safeParse({ email: "anna@example.at" });
    expect(result.success).toBe(false);
  });

  it("rejects a missing email", () => {
    const result = registrationWireSchema.safeParse({ name: "Anna" });
    expect(result.success).toBe(false);
  });

  it("rejects a malformed email", () => {
    const result = registrationWireSchema.safeParse({ name: "Anna", email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("rejects a group size outside the closed enum", () => {
    const result = registrationWireSchema.safeParse({ ...validBody, group: "A dozen people" });
    expect(result.success).toBe(false);
  });

  it("rejects an experience level outside the closed enum", () => {
    const result = registrationWireSchema.safeParse({ ...validBody, experience: "World-class" });
    expect(result.success).toBe(false);
  });

  it("rejects an unrecognized field — the wire schema is strict", () => {
    const result = registrationWireSchema.safeParse({ ...validBody, unexpectedField: "x" });
    expect(result.success).toBe(false);
  });
});

describe("parseRegistration — domain mapping", () => {
  it("maps wire names to the camelCase domain shape", () => {
    const domain = parseRegistration(validBody);
    expect(domain).toEqual({
      name: "Anna Berger",
      email: "anna@example.at",
      phone: "+43 660 1234567",
      expedition: "Mont Blanc",
      preferredDates: "Late February 2026",
      groupSize: "2 people",
      experienceLevel: "Some experience",
      message: "Looking forward to it.",
      contactConsent: true,
    });
  });

  it("throws a 422 AppError whose fieldErrors use wire field names", () => {
    expect.assertions(3);
    try {
      parseRegistration({ email: "not-an-email" });
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      const appError = error as AppError;
      expect(appError.statusCode).toBe(422);
      expect(Object.keys(appError.fieldErrors ?? {})).toEqual(expect.arrayContaining(["name", "email"]));
    }
  });

  it("ignores the honeypot and timing fields in the domain output", () => {
    const domain = parseRegistration({ ...validBody, website: "", _t: "1700000000000" });
    expect(domain).not.toHaveProperty("website");
    expect(domain).not.toHaveProperty("_t");
  });
});
