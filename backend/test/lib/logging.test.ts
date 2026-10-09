import { describe, expect, it } from "vitest";

import { redactSensitiveFields } from "../../src/lib/logging.js";

describe("redactSensitiveFields", () => {
  it("replaces the medical field with a placeholder", () => {
    const safe = redactSensitiveFields({ name: "Anna", medical: "Penicillin allergy" });
    expect(safe.medical).toBe("[redacted]");
    expect(safe.name).toBe("Anna");
  });

  it("never lets the original medical text reach the returned object", () => {
    const secret = "has a severe nut allergy and takes daily medication";
    const safe = redactSensitiveFields({ medical: secret });
    expect(JSON.stringify(safe)).not.toContain(secret);
  });

  it("is a no-op when no sensitive field is present", () => {
    const body = { name: "Anna", email: "anna@example.at" };
    expect(redactSensitiveFields(body)).toEqual(body);
  });

  it("does not mutate the original object", () => {
    const body = { medical: "secret" };
    const safe = redactSensitiveFields(body);
    expect(body.medical).toBe("secret");
    expect(safe.medical).toBe("[redacted]");
  });

  it("matches the field name case-insensitively", () => {
    const safe = redactSensitiveFields({ Medical: "secret", MEDICAL: "secret2" });
    expect(safe.Medical).toBe("[redacted]");
    expect(safe.MEDICAL).toBe("[redacted]");
  });
});
