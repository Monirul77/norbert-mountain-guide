/*
 * Converts a submitted <form> into the JSON shape the backend expects.
 * Every control's `name` is already the exact wire field name (Fields.tsx
 * sets `name={name ?? id}`), so this never renames anything — it only
 * normalizes browser quirks at the edges:
 *
 * - A `<select>` left on its disabled placeholder option submits `""`, but
 *   every optional enum field on the backend is `z.enum(...).optional()`,
 *   which only treats `undefined` as absent, not `""`. Dropping blank values
 *   here keeps "nothing selected" meaning the same thing on both sides.
 * - A checked `<input type="checkbox">` with no `value` attribute submits
 *   the string `"on"`, and an unchecked one is simply absent from
 *   `FormData` entirely. Reading checkboxes directly off the form element
 *   instead gives an explicit boolean either way.
 */
export function formToJson(form: HTMLFormElement): Record<string, unknown> {
  const data = new FormData(form);
  const result: Record<string, unknown> = {};

  for (const [key, value] of data.entries()) {
    if (typeof value !== "string" || value === "") continue;
    result[key] = value;
  }

  for (const checkbox of form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
    if (checkbox.name) result[checkbox.name] = checkbox.checked;
  }

  return result;
}
