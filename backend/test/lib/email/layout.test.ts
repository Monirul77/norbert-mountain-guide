import { describe, expect, it } from "vitest";

import { escapeHtml, htmlRow, renderLayout, textRow } from "../../../src/lib/email/layout.js";

describe("escapeHtml", () => {
  it("escapes the five HTML-significant characters", () => {
    expect(escapeHtml(`<script>alert('x') & "y"</script>`)).toBe(
      "&lt;script&gt;alert(&#39;x&#39;) &amp; &quot;y&quot;&lt;/script&gt;",
    );
  });

  it("leaves ordinary text untouched", () => {
    expect(escapeHtml("Anna Berger")).toBe("Anna Berger");
  });
});

describe("renderLayout", () => {
  it("escapes the title but not the pre-built body HTML", () => {
    const html = renderLayout("<Title>", "<p>already-safe body</p>");
    expect(html).toContain("&lt;Title&gt;");
    expect(html).toContain("<p>already-safe body</p>");
  });

  it("produces a complete, valid-looking HTML document", () => {
    const html = renderLayout("Subject", "<p>Body</p>");
    expect(html).toMatch(/^<!doctype html>/i);
    expect(html).toContain("<html");
    expect(html).toContain("</html>");
  });
});

describe("textRow / htmlRow", () => {
  it("renders a labelled row when a value is present", () => {
    expect(textRow("Name", "Anna")).toBe("Name: Anna\n");
    expect(htmlRow("Name", "Anna")).toContain("Name");
    expect(htmlRow("Name", "Anna")).toContain("Anna");
  });

  it("omits the row entirely for undefined or blank values", () => {
    expect(textRow("Name", undefined)).toBe("");
    expect(textRow("Name", "")).toBe("");
    expect(textRow("Name", "   ")).toBe("");
    expect(htmlRow("Name", undefined)).toBe("");
  });

  it("escapes HTML-significant characters in both label and value", () => {
    const html = htmlRow("<Label>", "<script>alert(1)</script>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
