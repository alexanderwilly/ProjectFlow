/**
 * Client-side reader for the bulk user-upload spreadsheet.
 *
 * The file is parsed here, in the browser, and only the extracted rows are sent
 * to the API — which validates every field again, per row. Header checking
 * belongs here because this is the only place the file itself exists; a wrong
 * file should fail loudly and completely rather than importing half of itself.
 *
 * ExcelJS is imported dynamically so its ~1MB bundle only loads when an admin
 * actually picks a file.
 */

/**
 * The five template columns, in order. The file must present exactly these.
 * Kept in step with templates/template-users.xlsx and with
 * USER_TEMPLATE_HEADERS in supabase/functions/api/services/user_service.ts.
 */
export const USER_TEMPLATE_HEADERS = [
  "fullname",
  "email",
  "password",
  "skill_level",
  "is_admin",
] as const;

export const TEMPLATE_FILE_NAME = "template-users.xlsx";

export const SPREADSHEET_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
];

export const MAX_BULK_ROWS = 500;

/** One row as the API expects it. */
export interface ParsedUserRow {
  full_name: string;
  email: string;
  password: string;
  skill_level: string;
  is_admin: string;
}

export interface ParsedUserFile {
  rows: ParsedUserRow[];
  /** Rows present in the sheet but entirely blank, and therefore ignored. */
  blankRowsSkipped: number;
}

function normalizeHeader(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";

  // A formula cell arrives as { formula, result }; a hyperlinked email as
  // { text, hyperlink }. Take the displayed value in both cases.
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("text" in obj) return String(obj.text ?? "").trim();
    if ("result" in obj) return String(obj.result ?? "").trim();
    if ("richText" in obj && Array.isArray(obj.richText)) {
      return obj.richText.map((part: { text?: string }) => part.text ?? "").join("").trim();
    }
    return "";
  }

  return String(value).trim();
}

/**
 * Compares the sheet's header row against the template.
 * Returns an error message naming what is wrong, or null when it matches.
 */
function checkHeaders(actual: string[]): string | null {
  const expected = USER_TEMPLATE_HEADERS.map(normalizeHeader);
  const found = actual.map(normalizeHeader).filter(Boolean);

  const missing = USER_TEMPLATE_HEADERS.filter(
    (_, i) => !found.includes(expected[i])
  );
  const unexpected = actual
    .filter((h) => normalizeHeader(h) && !expected.includes(normalizeHeader(h)));

  if (missing.length === 0 && unexpected.length === 0) return null;

  const parts: string[] = [];
  if (missing.length > 0) parts.push(`missing column(s): ${missing.join(", ")}`);
  if (unexpected.length > 0) parts.push(`unexpected column(s): ${unexpected.join(", ")}`);

  return `This file does not match the template — ${parts.join("; ")}. Download the template and use it unchanged.`;
}

/**
 * Reads the first worksheet of an .xlsx file into rows.
 * Throws with a readable message when the file is unusable.
 */
export async function parseUserTemplate(file: File): Promise<ParsedUserFile> {
  const ExcelJS = (await import("exceljs")).default;

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error("That file could not be read as an Excel workbook (.xlsx).");
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error("The workbook has no worksheets.");
  }

  // Indexed by real column number: eachCell() skips blank cells, which would
  // desync a dense array from the columns the data actually sits in.
  const headerRow = sheet.getRow(1);
  const headersByColumn = new Map<number, string>();
  for (let column = 1; column <= sheet.columnCount; column++) {
    const header = cellToString(headerRow.getCell(column).value);
    if (header) headersByColumn.set(column, header);
  }

  const headers = Array.from(headersByColumn.values());

  if (headers.length === 0) {
    throw new Error("The first row must contain the template's column headers.");
  }

  const headerError = checkHeaders(headers);
  if (headerError) throw new Error(headerError);

  // Locate each template column by its header, so a reordered (but complete)
  // sheet still reads correctly.
  const columnFor = (header: string): number => {
    for (const [column, actual] of headersByColumn) {
      if (normalizeHeader(actual) === normalizeHeader(header)) return column;
    }
    return -1;
  };

  // Spreadsheet column -> the field name the API expects.
  const columns = {
    full_name: columnFor("fullname"),
    email: columnFor("email"),
    password: columnFor("password"),
    skill_level: columnFor("skill_level"),
    is_admin: columnFor("is_admin"),
  };

  const rows: ParsedUserRow[] = [];
  let blankRowsSkipped = 0;

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
    const row = sheet.getRow(rowNumber);

    const parsed: ParsedUserRow = {
      full_name: cellToString(row.getCell(columns.full_name).value),
      email: cellToString(row.getCell(columns.email).value),
      password: cellToString(row.getCell(columns.password).value),
      skill_level: cellToString(row.getCell(columns.skill_level).value),
      is_admin: cellToString(row.getCell(columns.is_admin).value),
    };

    // Trailing formatting leaves empty rows behind; they are not errors.
    const isBlank = Object.values(parsed).every((v) => v === "");
    if (isBlank) {
      blankRowsSkipped++;
      continue;
    }

    rows.push(parsed);
  }

  if (rows.length === 0) {
    throw new Error("The template has the right columns but no data rows.");
  }

  if (rows.length > MAX_BULK_ROWS) {
    throw new Error(
      `This file has ${rows.length} rows. Please upload at most ${MAX_BULK_ROWS} at a time.`
    );
  }

  return { rows, blankRowsSkipped };
}
