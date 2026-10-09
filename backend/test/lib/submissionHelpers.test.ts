import { describe, expect, it } from "vitest";

import { summarizeEmailFailures } from "../../src/lib/submissionHelpers.js";
import type { EmailOutcome } from "../../src/lib/email/index.js";

const sent: EmailOutcome = { to: "guide@example.at", subject: "Guide notification", ok: true, id: "abc" };
const failed: EmailOutcome = {
  to: "anna@example.at",
  subject: "Your confirmation",
  ok: false,
  error: "smtp down",
};
const skipped: EmailOutcome = { to: "guide@example.at", subject: "Guide notification", ok: false, skipped: true };

describe("summarizeEmailFailures", () => {
  it("returns null when every outcome sent successfully", () => {
    expect(summarizeEmailFailures([sent, sent])).toBeNull();
  });

  it("returns null when every outcome was intentionally skipped — not a failure", () => {
    expect(summarizeEmailFailures([skipped, skipped])).toBeNull();
  });

  it("returns null for a mix of sent and skipped outcomes", () => {
    expect(summarizeEmailFailures([sent, skipped])).toBeNull();
  });

  it("summarizes a real failure", () => {
    expect(summarizeEmailFailures([failed])).toBe("Your confirmation: smtp down");
  });

  it("does not let a skipped outcome mask a real failure sitting alongside it", () => {
    expect(summarizeEmailFailures([skipped, failed])).toBe("Your confirmation: smtp down");
  });

  it("joins multiple real failures with ' | '", () => {
    const secondFailure: EmailOutcome = { to: "b@example.at", subject: "Other", ok: false, error: "timeout" };
    expect(summarizeEmailFailures([failed, secondFailure])).toBe(
      "Your confirmation: smtp down | Other: timeout",
    );
  });

  it("returns null for an empty outcome list", () => {
    expect(summarizeEmailFailures([])).toBeNull();
  });
});
