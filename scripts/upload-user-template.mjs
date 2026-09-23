/**
 * Publishes the bulk user-upload template to Supabase Storage.
 *
 *   npm install --save-dev exceljs      # once, if not already present
 *   node scripts/upload-user-template.mjs
 *
 * The template is authored by hand at templates/template-users.xlsx — that
 * workbook is the single source of truth. This script does not generate it; it
 * reads it, checks its header row still matches the contract the bulk uploader
 * enforces, and uploads it. Run it whenever the workbook changes.
 *
 * The header check is the point: if someone renames a column in the workbook
 * without updating USER_TEMPLATE_HEADERS in
 *   supabase/functions/api/services/user_service.ts
 *   frontend/src/lib/userTemplate.ts
 * then every admin's bulk upload would be rejected for "not matching the
 * template" — while the template they downloaded is the thing that changed.
 * Failing here, at publish time, is far cheaper than failing there.
 *
 * Note: the repo's root package.json is gitignored (the blanket *.json rule in
 * .gitignore), so the exceljs devDependency does not travel with a clone —
 * hence the install line above.
 */

import "dotenv/config";
import { readFile } from "node:fs/promises";
import ExcelJS from "exceljs";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "projectflow";
const SOURCE_PATH = "templates/template-users.xlsx";
const STORAGE_PATH = "templates/users/template-users.xlsx";
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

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
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_KEY must be set (see .env).");
  }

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

  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error } = await db.storage
    .from(BUCKET)
    .upload(STORAGE_PATH, buffer, { contentType: XLSX_MIME, upsert: true });

  if (error) throw new Error(`Upload failed: ${error.message}`);

  console.log(`Uploaded to ${BUCKET}/${STORAGE_PATH}`);
}

main().catch((err) => {
  console.error(`\n${err.message}`);
  process.exit(1);
});
