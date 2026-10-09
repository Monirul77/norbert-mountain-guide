import { describe, expect, it } from "vitest";

import { parseFeedback, feedbackWireSchema } from "../../src/modules/feedback/feedback.schema.js";

describe("feedbackWireSchema — valid", () => {
  it("accepts a fully filled-in submission", () => {
    const result = feedbackWireSchema.safeParse({
      name: "Anna",
      email: "anna@example.at",
      expedition: "Matterhorn",
      rating: "Excellent",
      positives: "Everything.",
      improvements: "Nothing.",
      recommend: "Yes, definitely",
      testimonial: true,
    });
    expect(result.success).toBe(true);
  });

  it("accepts a completely empty submission — nothing is required", () => {
    const result = feedbackWireSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("defaults testimonial consent to false when unticked (absent)", () => {
    const result = feedbackWireSchema.parse({});
    expect(result.testimonial).toBe(false);
  });

  it("accepts the 'General feedback' fallback expedition option", () => {
    expect(feedbackWireSchema.safeParse({ expedition: "General feedback" }).success).toBe(true);
  });

  it("accepts an expedition not in the known list — the field is deliberately flexible", () => {
    expect(feedbackWireSchema.safeParse({ expedition: "Some New Trip" }).success).toBe(true);
  });

  it("treats a blank email as absent rather than invalid", () => {
    const result = feedbackWireSchema.safeParse({ email: "" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBeUndefined();
  });
});

describe("feedbackWireSchema — invalid", () => {
  it("rejects a present but malformed email", () => {
    expect(feedbackWireSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });

  it("rejects a rating outside the closed enum", () => {
    expect(feedbackWireSchema.safeParse({ rating: "Amazing" }).success).toBe(false);
  });

  it("rejects a recommend value outside the closed enum", () => {
    expect(feedbackWireSchema.safeParse({ recommend: "Absolutely" }).success).toBe(false);
  });

  it("rejects an unrecognized field", () => {
    expect(feedbackWireSchema.safeParse({ unexpected: "x" }).success).toBe(false);
  });
});

describe("parseFeedback — domain mapping", () => {
  it("maps testimonial consent and leaves everything else optional", () => {
    const domain = parseFeedback({ rating: "Good", testimonial: true });
    expect(domain).toEqual({
      name: undefined,
      email: undefined,
      expedition: undefined,
      rating: "Good",
      positives: undefined,
      improvements: undefined,
      recommend: undefined,
      testimonialConsent: true,
    });
  });
});
