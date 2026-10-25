/**
 * Publishes the bulk user-upload template to backend/'s local file storage.
 * (scripts/upload-user-template.mjs is the Supabase Storage equivalent.)
 *
 *   node scripts/publish-user-template-local.mjs
 *
 * Same contract as the Supabase script: templates/template-users.xlsx is the
 * single source of truth, its header row must still match the columns the bulk
 * uploader enforces, and the file lands at the object key the API serves:
 *   templates/users/template-users.xlsx   (under STORAGE_DIR)
 *
 * The header check is the point: if someone renames a column in the workbook
 * without updating USER_TEMPLATE_HEADERS in
 *   backend/services/user_service.ts
 *   frontend/src/lib/userTemplate.ts
 * then every admin's bulk upload would be rejected for "not matching the
 * template". Failing here, at publish time, is far cheaper than failing there.
 */

import "dotenv/config";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import ExcelJS from "exceljs";

const SOURCE_PATH = "templates/template-users.xlsx";
const STORAGE_KEY = "templates/users/template-users.xlsx";

/** Must match USER_TEMPLATE_HEADERS on both the API and the frontend parser. */
const EXPECTED_HEADERS = ["fullname", "email", "password", "skill_level", "is_admin"];

function normalize(value) {
  if (value && typeof value === "object") {
    value = value.text ?? value.result ?? "";
  }
  return String(value ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

async function readHeaders(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  // The parser only ever reads the first worksheet.
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error(`${SOURCE_PATH} has no worksheets.`);

  const headers = [];
  sheet.getRow(1).eachCell({ includeEmpty: false }, (cell) => {
    headers.push(normalize(cell.value));
  });

  return { headers, sheetName: sheet.name, rowCount: sheet.rowCount };
}

function assertHeadersMatch(headers) {
  const missing = EXPECTED_HEADERS.filter((h) => !headers.includes(h));
  const unexpected = headers.filter((h) => h && !EXPECTED_HEADERS.includes(h));

  if (missing.length === 0 && unexpected.length === 0) return;

  const parts = [];
  if (missing.length) parts.push(`missing: ${missing.join(", ")}`);
  if (unexpected.length) parts.push(`unexpected: ${unexpected.join(", ")}`);

  throw new Error(
    `${SOURCE_PATH} does not match the expected columns (${parts.join("; ")}).\n` +
      `Expected exactly: ${EXPECTED_HEADERS.join(", ")}\n` +
      `Found:            ${headers.join(", ")}\n` +
      "Either fix the workbook, or update USER_TEMPLATE_HEADERS in both " +
      "user_service.ts and frontend/src/lib/userTemplate.ts to match it."
  );
}

async function main() {
  const root = path.resolve(process.env.STORAGE_DIR || "./storage/projectflow");

  let buffer;
  try {
    buffer = await readFile(SOURCE_PATH);
  } catch {
    throw new Error(`Could not read ${SOURCE_PATH}. Is the workbook in place?`);
  }

  const { headers, sheetName, rowCount } = await readHeaders(buffer);
  assertHeadersMatch(headers);

  console.log(`Read ${SOURCE_PATH} (${buffer.length} bytes)`);
  console.log(`  sheet "${sheetName}", ${Math.max(0, rowCount - 1)} data row(s)`);
  console.log(`  columns: ${headers.join(", ")}`);

  const target = path.join(root, ...STORAGE_KEY.split("/"));
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, buffer);

  console.log(`Published to ${target}`);
}

main().catch((err) => {
  console.error(`\n${err.message}`);
  process.exit(1);
});
