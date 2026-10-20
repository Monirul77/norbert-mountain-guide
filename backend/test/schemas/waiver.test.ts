import { describe, expect, it } from "vitest";

import { WAIVER_ACKNOWLEDGEMENT_TEXTS } from "../../src/lib/formOptions.js";
import {
  parseWaiver,
  validateWaiverBusinessRules,
  waiverWireSchema,
} from "../../src/modules/waiver/waiver.schema.js";

const validBody = {
  name: "Anna Berger",
  dob: "1991-04-02",
  "ec-name": "Felix Berger",
  "ec-phone": "+43 660 1234567",
  medical: "Mild penicillin allergy.",
  "ack-0": true,
  "ack-1": true,
  "ack-2": true,
  "ack-3": true,
  "ack-4": true,
  signature: "Anna Berger",
  date: "2026-10-09",
};

describe("waiverWireSchema — valid", () => {
  it("accepts a fully filled-in submission", () => {
    expect(waiverWireSchema.safeParse(validBody).success).toBe(true);
  });

  it("accepts the minimum: name, emergency contact and signature only", () => {
    const result = waiverWireSchema.safeParse({
      name: "Anna",
      "ec-name": "Felix",
      "ec-phone": "+43 660 1234567",
      signature: "Anna",
    });
    expect(result.success).toBe(true);
  });

  it("accepts a blank medical field — the frontend's hint says 'leave blank if none apply'", () => {
    const result = waiverWireSchema.safeParse({ ...validBody, medical: "" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.medical).toBeUndefined();
  });

  it("defaults every acknowledgement to false when unticked (absent)", () => {
    const { name, "ec-name": ecName, "ec-phone": ecPhone, signature } = validBody;
    const result = waiverWireSchema.parse({ name, "ec-name": ecName, "ec-phone": ecPhone, signature });
    expect(result["ack-0"]).toBe(false);
    expect(result["ack-1"]).toBe(false);
    expect(result["ack-2"]).toBe(false);
    expect(result["ack-3"]).toBe(false);
    expect(result["ack-4"]).toBe(false);
  });
});

describe("waiverWireSchema — invalid", () => {
  it("rejects a missing participant name", () => {
    expect(
      waiverWireSchema.safeParse({ "ec-name": "Felix", "ec-phone": "+43", signature: "Anna" }).success,
    ).toBe(false);
  });

  it("rejects a missing emergency contact name or phone", () => {
    expect(
      waiverWireSchema.safeParse({ name: "Anna", "ec-phone": "+43", signature: "Anna" }).success,
    ).toBe(false);
    expect(
      waiverWireSchema.safeParse({ name: "Anna", "ec-name": "Felix", signature: "Anna" }).success,
    ).toBe(false);
  });

  it("rejects a missing signature", () => {
    expect(
      waiverWireSchema.safeParse({ name: "Anna", "ec-name": "Felix", "ec-phone": "+43" }).success,
    ).toBe(false);
  });

  it("rejects a malformed date of birth", () => {
    expect(waiverWireSchema.safeParse({ ...validBody, dob: "04/02/1991" }).success).toBe(false);
  });

  it("reports a validation error under the exact hyphenated wire name", () => {
    const result = waiverWireSchema.safeParse({ ...validBody, "ec-name": "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("ec-name");
    }
  });
});

describe("parseWaiver — domain mapping", () => {
  it("maps hyphenated wire names to camelCase domain fields", () => {
    const domain = parseWaiver(validBody);
    expect(domain.emergencyContactName).toBe("Felix Berger");
    expect(domain.emergencyContactPhone).toBe("+43 660 1234567");
    expect(domain.participantName).toBe("Anna Berger");
    expect(domain.signatureTyped).toBe("Anna Berger");
    expect(domain.signedOn).toBe("2026-10-09");
    expect(domain.dateOfBirth).toBe("1991-04-02");
  });

  it("collects the five acknowledgement checkboxes into a positional array", () => {
    const domain = parseWaiver({ ...validBody, "ack-2": false });
    expect(domain.acknowledgements).toEqual([true, true, false, true, true]);
  });

  it("snapshots the current acknowledgement wording alongside the checkbox values", () => {
    const domain = parseWaiver(validBody);
    expect(domain.acknowledgementTexts).toEqual([...WAIVER_ACKNOWLEDGEMENT_TEXTS]);
    expect(domain.acknowledgementTexts).toHaveLength(domain.acknowledgements.length);
  });

  it("carries the medical field through for the Phase 5 encryption step", () => {
    const domain = parseWaiver(validBody);
    expect(domain.medical).toBe("Mild penicillin allergy.");
  });

  it("maps a blank medical field to undefined, not an empty string", () => {
    const domain = parseWaiver({ ...validBody, medical: "" });
    expect(domain.medical).toBeUndefined();
  });

  it("surfaces an ec-name validation failure under its wire name, not a camelCase guess", () => {
    expect.assertions(1);
    try {
      parseWaiver({ ...validBody, "ec-name": "" });
    } catch (error) {
      const appError = error as { fieldErrors?: Record<string, string[]> };
      expect(appError.fieldErrors).toHaveProperty("ec-name");
    }
  });
});

describe("validateWaiverBusinessRules", () => {
  // waiverWireSchema.parse fills in the checkbox/honeypot defaults (false),
  // matching exactly what a route handler would have after shape validation.
  const validWire = waiverWireSchema.parse(validBody);

  it("passes when every acknowledgement is ticked and the signature matches the name", () => {
    expect(validateWaiverBusinessRules(validWire)).toEqual({});
  });

  it("reports each unticked acknowledgement under its own wire name", () => {
    const errors = validateWaiverBusinessRules({ ...validWire, "ack-1": false, "ack-3": false });
    expect(Object.keys(errors).sort()).toEqual(["ack-1", "ack-3"]);
  });

  it("reports all five when none are ticked", () => {
    const errors = validateWaiverBusinessRules({
      ...validWire,
      "ack-0": false,
      "ack-1": false,
      "ack-2": false,
      "ack-3": false,
      "ack-4": false,
    });
    expect(Object.keys(errors).sort()).toEqual(["ack-0", "ack-1", "ack-2", "ack-3", "ack-4"]);
  });

  it("reports a signature that doesn't match the participant's name", () => {
    const errors = validateWaiverBusinessRules({ ...validWire, signature: "Someone Else" });
    expect(errors).toHaveProperty("signature");
  });

  it("tolerates whitespace and case differences between name and signature", () => {
    const errors = validateWaiverBusinessRules({
      ...validWire,
      name: "Anna   Berger",
      signature: "  anna berger ",
    });
    expect(errors).toEqual({});
  });

  it("combines acknowledgement and signature failures in one result", () => {
    const errors = validateWaiverBusinessRules({
      ...validWire,
      "ack-2": false,
      signature: "Wrong Name",
    });
    expect(Object.keys(errors).sort()).toEqual(["ack-2", "signature"]);
  });
});
