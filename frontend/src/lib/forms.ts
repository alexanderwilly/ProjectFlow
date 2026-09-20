/**
 * Helpers for numeric form fields that are allowed to be *empty*.
 *
 * A controlled `<input type="number">` wired up as
 * `onChange={(e) => setValue(Number(e.target.value))}` cannot be cleared:
 * `Number("")` is `0`, so deleting the last digit snaps the box to 0 rather
 * than leaving it blank. Worse, 0 is a legitimate value for some of these
 * fields, so "empty" and "zero" become indistinguishable.
 *
 * The fix is to hold the raw string in state and only parse it at submit time.
 * Required-ness is then enforced by the validation, not by the input coercing
 * itself to a number the user never typed.
 */

/** What a numeric field holds: the raw input string, or a seeded number. */
export type NumericFieldValue = number | string;

/**
 * Parses a possibly-empty numeric field.
 * Returns `null` for empty or non-numeric input — never 0, so callers can tell
 * "left blank" apart from "typed zero".
 */
export function parseNumericField(value: NumericFieldValue): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/** As above, rounded to a whole number. */
export function parseIntegerField(value: NumericFieldValue): number | null {
  const parsed = parseNumericField(value);
  return parsed === null ? null : Math.round(parsed);
}

/** True when the field has been left blank. */
export function isBlank(value: NumericFieldValue): boolean {
  return typeof value === "string" && value.trim() === "";
}
