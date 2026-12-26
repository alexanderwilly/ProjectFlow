import path from "node:path";
import dotenv from "dotenv";

/**
 * Must be the first import of index.ts. Hands backend/db/mysql.ts the
 * SELECT-only account instead of the app's. dotenv never overwrites a variable
 * that is already set, so the read-write login is never used in this process.
 */
dotenv.config({ path: path.resolve(import.meta.dirname, "../.env"), quiet: true });

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`${name} is missing from .env. See mcp/README.md, step 2.`);
    process.exit(1);
  }
  return value;
}

process.env.DB_USER = required("MCP_DB_USER");
process.env.DB_PASSWORD = required("MCP_DB_PASSWORD");

export const apiKey = required("MCP_API_KEY");
if (apiKey.length < 32) {
  console.error("MCP_API_KEY must be at least 32 characters. See mcp/README.md, step 2.");
  process.exit(1);
}

export const port = Number(process.env.MCP_PORT || 8080);
