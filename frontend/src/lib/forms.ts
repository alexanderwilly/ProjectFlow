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

/**
 * For whole-number fields. Returns the value as typed — a fraction is left for
 * the caller's `Number.isInteger` check to reject, never rounded, because the
 * database stores these as integers and rounding would save a number the user
 * never entered.
 */
export function parseIntegerField(value: NumericFieldValue): number | null {
  return parseNumericField(value);
}

/**
 * Text limits, matching the MySQL columns (database/mysql/002_schema.sql).
 * Names are VARCHAR(255), codes VARCHAR(100). The API enforces the same limits.
 */
export const NAME_MAX_LENGTH = 255;
export const CODE_MAX_LENGTH = 100;

/**
 * Suggests the next code in a prefix series (JOB3, OUT2, TASK7) that isn't
 * taken yet. Codes must be unique within their parent, and "count + 1" collides
 * as soon as something earlier in the series is deleted. Case-insensitive, like
 * the database.
 */
export function nextFreeCode(prefix: string, existingCodes: (string | null | undefined)[]): string {
  const taken = new Set(existingCodes.filter(Boolean).map((c) => String(c).trim().toUpperCase()));
  let n = taken.size + 1;
  while (taken.has(`${prefix}${n}`.toUpperCase())) n++;
  return `${prefix}${n}`;
}

/** True when the field has been left blank. */
export function isBlank(value: NumericFieldValue): boolean {
  return typeof value === "string" && value.trim() === "";
}
