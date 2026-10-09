import { describe, expect, it } from "vitest";

import { checkForSpam, MIN_FORM_FILL_MS } from "../../src/lib/honeypot.js";

/** A fixed "now" so elapsed-time math in these tests is exact, not flaky. */
const NOW = 1_700_000_000_000;
const now = () => NOW;

describe("checkForSpam — honeypot", () => {
  it("flags a filled honeypot regardless of timing", () => {
    const result = checkForSpam(
      { website: "http://spam.example", _t: String(NOW - 10_000) },
      { now },
    );
    expect(result).toEqual({ isSpam: true, reason: "honeypot_filled" });
  });

  it("ignores a blank or whitespace-only honeypot", () => {
    expect(checkForSpam({ website: "" }, { now }).isSpam).toBe(false);
    expect(checkForSpam({ website: "   " }, { now }).isSpam).toBe(false);
  });

  it("ignores an absent honeypot field", () => {
    expect(checkForSpam({}, { now }).isSpam).toBe(false);
  });
});

describe("checkForSpam — timing", () => {
  it("flags a submission completed well under the minimum fill time", () => {
    const renderedAt = NOW - 500; // 0.5s elapsed
    const result = checkForSpam({ _t: String(renderedAt) }, { now });
    expect(result).toEqual({ isSpam: true, reason: "submitted_too_fast" });
  });

  it("flags a submission at exactly the boundary minus one millisecond", () => {
    const renderedAt = NOW - (MIN_FORM_FILL_MS - 1);
    expect(checkForSpam({ _t: String(renderedAt) }, { now }).isSpam).toBe(true);
  });

  it("allows a submission at exactly the minimum fill time", () => {
    const renderedAt = NOW - MIN_FORM_FILL_MS;
    expect(checkForSpam({ _t: String(renderedAt) }, { now }).isSpam).toBe(false);
  });

  it("allows a submission comfortably over the minimum fill time", () => {
    const renderedAt = NOW - 10_000;
    expect(checkForSpam({ _t: String(renderedAt) }, { now }).isSpam).toBe(false);
  });

  it("respects a custom minFillMs", () => {
    const renderedAt = NOW - 4_000;
    expect(checkForSpam({ _t: String(renderedAt) }, { now, minFillMs: 5_000 }).isSpam).toBe(true);
    expect(checkForSpam({ _t: String(renderedAt) }, { now, minFillMs: 3_000 }).isSpam).toBe(false);
  });

  it("does not treat a missing timestamp as spam — an API client may omit it", () => {
    expect(checkForSpam({}, { now })).toEqual({ isSpam: false });
  });

  it("does not treat an unparsable timestamp as spam, since timing can't be judged", () => {
    expect(checkForSpam({ _t: "not-a-number" }, { now }).isSpam).toBe(false);
    expect(checkForSpam({ _t: "" }, { now }).isSpam).toBe(false);
  });

  it("flags a timestamp from the future the same as 'too fast' — only skew or tampering produces one", () => {
    const renderedAt = NOW + 60_000;
    expect(checkForSpam({ _t: String(renderedAt) }, { now }).isSpam).toBe(true);
  });

  it("rejects a zero or negative timestamp as unusable rather than trusting it", () => {
    expect(checkForSpam({ _t: "0" }, { now }).isSpam).toBe(false);
    expect(checkForSpam({ _t: "-100" }, { now }).isSpam).toBe(false);
  });
});

describe("checkForSpam — combined", () => {
  it("passes a normal, well-timed, honeypot-empty submission", () => {
    const renderedAt = NOW - 8_000;
    const result = checkForSpam({ website: "", _t: String(renderedAt) }, { now });
    expect(result).toEqual({ isSpam: false });
  });

  it("uses the real clock when no override is supplied", () => {
    const result = checkForSpam({ _t: String(Date.now()) });
    expect(result.isSpam).toBe(true); // submitted "now" — zero elapsed time
  });
});
