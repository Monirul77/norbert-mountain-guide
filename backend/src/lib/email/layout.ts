/*
 * Shared HTML wrapper and escaping helper for every email template.
 *
 * No templating engine: these are plain tagged-template-style functions.
 * Every template always produces BOTH a plain-text and an HTML body — a
 * text-only body is more likely to be misread or clipped by a spam filter,
 * and an HTML-only one fails for any recipient on a plain-text client.
 */

/** Escapes the five HTML-significant characters. Every piece of user-submitted
 * text (a name, a message, free-form notes) must pass through this before it
 * is interpolated into an HTML body — none of it has been sanitized upstream,
 * and a submitted "name" of `<script>` must render as inert text, not markup. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Wraps a body (already-escaped HTML) in the shared branded shell. Kept
 * deliberately plain — no external stylesheet, no webfont, no tracking pixel
 * — so it renders identically in every mail client.
 */
export function renderLayout(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f5f3ef;font-family:Georgia,'Times New Roman',serif;color:#2a2a28;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width:560px;background-color:#ffffff;border:1px solid #e3ddd2;">
            <tr>
              <td style="padding:28px 32px 8px;border-bottom:1px solid #e3ddd2;">
                <p style="margin:0;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#8a7f6a;">
                  Norbert Mountain Guide
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 32px;font-size:15px;line-height:1.6;">
                ${bodyHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/** A single labelled row for the plain-text body: "Label: value". Omits blank values entirely. */
export function textRow(label: string, value: string | undefined): string {
  if (value === undefined || value.trim() === "") return "";
  return `${label}: ${value}\n`;
}

/** The same row rendered as an HTML `<p>`, skipped when the value is blank. */
export function htmlRow(label: string, value: string | undefined): string {
  if (value === undefined || value.trim() === "") return "";
  return `<p style="margin:0 0 10px;"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`;
}
