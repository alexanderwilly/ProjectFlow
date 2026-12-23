import mysql, { FieldPacket, Pool, ResultSetHeader } from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

/**
 * MySQL access for the API.
 *
 * The services were written against supabase-js, so this module exposes the
 * same chainable shape (`db.from("tasks").select("...").eq(...).maybeSingle()`)
 * for the subset of PostgREST features they actually use, and turns each chain
 * into parameterized SQL. Keeping the call sites as they were is what makes the
 * port a 1:1 translation instead of a 6,000-line rewrite.
 *
 * Supported: select (columns, "*", many-to-one embeds such as
 * `leader:users!projects_project_leader_uid_fkey (id, full_name)`, and
 * { count: "exact", head: true }), insert, update, upsert, delete, eq, neq,
 * gt, gte, lt, lte, in, is, ilike, or (eq/neq/in/is/gt/gte/lt/lte terms),
 * order, limit, single, maybeSingle.
 *
 * Like supabase-js, a query never throws: it resolves to { data, error, count }.
 *
 * Response shapes follow PostgREST so the frontend sees no difference:
 * booleans are true/false, DATE is "YYYY-MM-DD", DATETIME is
 * "YYYY-MM-DDTHH:MM:SS.ffffff+00:00" (UTC).
 */

const dbHost = process.env.DB_HOST || "127.0.0.1";
const isLocalDb = ["127.0.0.1", "localhost", "::1"].includes(dbHost);

const pool: Pool = mysql.createPool({
  host: dbHost,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "projectflow",
  charset: "utf8mb4",
  connectionLimit: 10,
  // Values are converted in typeCast / toDbValue; this keeps any Date that
  // slips through interpreted as UTC as well.
  timezone: "Z",
  // MySQL 8.4's caching_sha2_password needs the server's RSA key for the first
  // login after a restart when the connection isn't TLS. Fetching it is only
  // safe when the server is on this machine; a remote server should use `ssl`.
  allowPublicKeyRetrieval: isLocalDb,
  typeCast(field, next) {
    if (field.type === "TINY" && field.length === 1) {
      const value = field.string();
      return value === null ? null : value === "1";
    }
    if (field.type === "DATE") {
      return field.string();
    }
    if (field.type === "DATETIME" || field.type === "TIMESTAMP") {
      const value = field.string();
      return value === null ? null : toPostgrestTimestamp(value);
    }
    return next();
  },
});

// Every column default (CURRENT_TIMESTAMP) and ON UPDATE runs in the session
// time zone, which on Laragon is the machine's local zone. Pin it to UTC.
pool.on("connection", (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

if (!process.env.DB_USER) {
  console.warn("Warning: DB_USER / DB_PASSWORD are not defined in environment variables.");
}

// -----------------------------------------------------------------------------
// Schema metadata the query builder needs
// -----------------------------------------------------------------------------

/** Primary keys. Single-column uuid keys are generated here on insert. */
const PRIMARY_KEYS: Record<string, string[]> = {
  users: ["id"],
  sessions: ["id"],
  projects: ["id"],
  project_enrollments: ["project_id", "user_id"],
  project_counters: ["project_id"],
  jobs: ["id"],
  deliverables: ["id"],
  tasks: ["id"],
  subtasks: ["id"],
  claims: ["id"],
  validations: ["id"],
  attachments: ["id"],
  logs: ["log_id"],
};

/** Tables whose primary key is a uuid the API generates (MySQL has no RETURNING). */
const GENERATED_UUID_KEYS: Record<string, string> = {
  users: "id",
  projects: "id",
  jobs: "id",
  deliverables: "id",
  tasks: "id",
  subtasks: "id",
  claims: "id",
  validations: "id",
  attachments: "id",
  logs: "log_id",
};

/** Many-to-one foreign keys: [constraint name, table, column, referenced table]. */
const FOREIGN_KEYS: ReadonlyArray<[string, string, string, string]> = [
  ["sessions_user_id_fkey", "sessions", "user_id", "users"],
  ["projects_project_leader_uid_fkey", "projects", "project_leader_uid", "users"],
  ["project_enrollments_project_id_fkey", "project_enrollments", "project_id", "projects"],
  ["project_enrollments_user_id_fkey", "project_enrollments", "user_id", "users"],
  ["project_counters_project_id_fkey", "project_counters", "project_id", "projects"],
  ["jobs_project_id_fkey", "jobs", "project_id", "projects"],
  ["jobs_pic_uid_fkey", "jobs", "pic_uid", "users"],
  ["deliverables_job_id_fkey", "deliverables", "job_id", "jobs"],
  ["tasks_deliverable_id_fkey", "tasks", "deliverable_id", "deliverables"],
  ["tasks_assignee_uid_fkey", "tasks", "assignee_uid", "users"],
  ["subtasks_task_id_fkey", "subtasks", "task_id", "tasks"],
  ["claims_project_id_fkey", "claims", "project_id", "projects"],
  ["claims_task_id_fkey", "claims", "task_id", "tasks"],
  ["validations_project_id_fkey", "validations", "project_id", "projects"],
  ["validations_task_id_fkey", "validations", "task_id", "tasks"],
  ["validations_validator_uid_fkey", "validations", "validator_uid", "users"],
  ["validations_claim_id_fkey", "validations", "claim_id", "claims"],
  ["attachments_project_id_fkey", "attachments", "project_id", "projects"],
  ["attachments_claim_id_fkey", "attachments", "claim_id", "claims"],
  ["attachments_validation_id_fkey", "attachments", "validation_id", "validations"],
  ["attachments_uploaded_by_fkey", "attachments", "uploaded_by", "users"],
  ["logs_project_id_fkey", "logs", "project_id", "projects"],
  ["logs_actor_uid_fkey", "logs", "actor_uid", "users"],
];

function resolveForeignKey(table: string, target: string, hint?: string): string {
  const candidates = FOREIGN_KEYS.filter(
    ([name, from, , to]) => from === table && to === target && (!hint || name === hint)
  );
  if (candidates.length !== 1) {
    throw new Error(
      `Cannot embed "${target}" in "${table}": ${candidates.length === 0 ? "no" : "more than one"} matching foreign key${hint ? ` named ${hint}` : ""}.`
    );
  }
  return candidates[0][2];
}

// -----------------------------------------------------------------------------
// Value conversion
// -----------------------------------------------------------------------------

const UTC_ISO = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?)(?:Z|[+-]00:?00)$/;
const OFFSET_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/;

/** "2026-10-23 13:05:34.153500" -> "2026-10-23T13:05:34.1535+00:00" (PostgREST's format). */
function toPostgrestTimestamp(value: string): string {
  const [date, time] = value.split(" ");
  const trimmed = time.includes(".") ? time.replace(/\.?0+$/, "") : time;
  return `${date}T${trimmed}+00:00`;
}

function formatUtc(date: Date): string {
  return date.toISOString().replace("T", " ").replace("Z", "");
}

/**
 * JS value -> MySQL parameter. ISO timestamps carrying a zone (what
 * Date.toISOString() and PostgREST produce) become UTC DATETIME literals, since
 * MySQL does not accept the trailing "Z".
 */
function toDbValue(value: any): any {
  if (value === undefined) return null;
  if (value instanceof Date) return formatUtc(value);
  if (typeof value === "string") {
    const utc = UTC_ISO.exec(value);
    if (utc) return `${utc[1]} ${utc[2]}`;
    if (OFFSET_ISO.test(value)) {
      const parsed = new Date(value);
      if (!Number.isNaN(parsed.getTime())) return formatUtc(parsed);
    }
  }
  return value;
}

// -----------------------------------------------------------------------------
// Column limits (mirror database/mysql/002_schema.sql)
// -----------------------------------------------------------------------------

/**
 * Postgres `text` and `integer` columns accepted anything the services passed
 * through. Their MySQL counterparts are bounded: VARCHAR(n) rejects longer text
 * with a raw "Data too long" error, and INT columns silently round 2.5 to 3.
 * Every write is checked against these rules first, so the user gets a message
 * that names the field instead.
 *
 *   text: n -> VARCHAR(n), counted in characters like MySQL does
 *   bytes: n -> TEXT, which MySQL caps at 65,535 bytes
 *   integer -> INT / BIGINT, whole numbers only
 */
type ColumnRule = { label: string; text?: number; bytes?: number; integer?: true };

const NAME_MAX = 255;
const CODE_MAX = 100;
const TEXT_MAX_BYTES = 65535;

const COLUMN_RULES: Record<string, Record<string, ColumnRule>> = {
  users: {
    full_name: { label: "Full name", text: NAME_MAX },
    email: { label: "Email address", text: NAME_MAX },
    skill_level: { label: "Skill level", integer: true },
  },
  projects: {
    name: { label: "Project name", text: NAME_MAX },
  },
  jobs: {
    job_code: { label: "Job code", text: CODE_MAX },
    title: { label: "Job title", text: NAME_MAX },
    minimal_job_level: { label: "Minimal job level", integer: true },
    estimated_hours: { label: "Billable hours", integer: true },
  },
  deliverables: {
    deliverable_code: { label: "Deliverable code", text: CODE_MAX },
    name: { label: "Deliverable name", text: NAME_MAX },
    workload_weight: { label: "Workload weight", integer: true },
  },
  tasks: {
    task_code: { label: "Task code", text: CODE_MAX },
    name: { label: "Task name", text: NAME_MAX },
    weight: { label: "Task weight", integer: true },
    progress: { label: "Progress", integer: true },
    assignee_name: { label: "Assignee name", text: NAME_MAX },
  },
  subtasks: {
    name: { label: "Subtask name", text: NAME_MAX },
  },
  claims: {
    description: { label: "Work description", bytes: TEXT_MAX_BYTES },
    proof_link: { label: "Proof link", bytes: TEXT_MAX_BYTES },
  },
  validations: {
    reason: { label: "Validator note", bytes: TEXT_MAX_BYTES },
    revised_progress: { label: "Revised progress", integer: true },
  },
  attachments: {
    file_name: { label: "File name", text: NAME_MAX },
    mime_type: { label: "File type", text: NAME_MAX },
  },
  logs: {
    reason: { label: "Reason", bytes: TEXT_MAX_BYTES },
    change_log_text: { label: "Change description", bytes: TEXT_MAX_BYTES },
  },
};

class ValidationError extends Error {
  code = "22001";
}

/** Throws a ValidationError naming the first value that would not fit its column. */
function assertRowFits(table: string, row: Record<string, any>): void {
  const rules = COLUMN_RULES[table];
  if (!rules) return;

  for (const [column, value] of Object.entries(row)) {
    const rule = rules[column];
    if (!rule || value === null || value === undefined) continue;

    if (rule.text && typeof value === "string" && [...value].length > rule.text) {
      throw new ValidationError(`${rule.label} can't be longer than ${rule.text} characters.`);
    }
    if (rule.bytes && typeof value === "string" && Buffer.byteLength(value, "utf8") > rule.bytes) {
      throw new ValidationError(`${rule.label} is too long.`);
    }
    if (rule.integer && value !== "" && !Number.isInteger(Number(value))) {
      throw new ValidationError(`${rule.label} must be a whole number.`);
    }
  }
}

/** supabase-js serializes with JSON.stringify, which drops undefined keys. */
function definedEntries(row: Record<string, any>): [string, any][] {
  return Object.entries(row).filter(([, value]) => value !== undefined);
}

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

function ident(name: string): string {
  if (!IDENTIFIER.test(name)) throw new Error(`Invalid identifier: ${name}`);
  return `\`${name}\``;
}

// -----------------------------------------------------------------------------
// Select-string parsing ("id, name, leader:users!fkey (id, full_name)")
// -----------------------------------------------------------------------------

interface EmbedNode {
  alias: string;
  table: string;
  hint?: string;
  children: SelectNode[];
}
type SelectNode = { column: string } | { embed: EmbedNode };

function splitTopLevel(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of input) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
}

function parseSelect(spec: string): SelectNode[] {
  return splitTopLevel(spec.replace(/\s+/g, " ")).map((part): SelectNode => {
    const open = part.indexOf("(");
    if (open === -1) return { column: part };

    const head = part.slice(0, open).trim();
    const body = part.slice(open + 1, part.lastIndexOf(")"));
    const [aliasOrTable, maybeTable] = head.includes(":") ? head.split(":") : [head, head];
    const [table, hint] = maybeTable.split("!");
    return {
      embed: {
        alias: aliasOrTable.trim(),
        table: table.trim(),
        hint: hint?.trim(),
        children: parseSelect(body),
      },
    };
  });
}

// -----------------------------------------------------------------------------
// Query builder
// -----------------------------------------------------------------------------

export interface DbError {
  message: string;
  code?: string;
}

export interface DbResult<T = any> {
  data: T;
  error: DbError | null;
  count: number | null;
}

type Operation = "select" | "insert" | "upsert" | "update" | "delete";

interface Condition {
  sql: string;
  params: any[];
}

const MYSQL_TO_PG_CODES: Record<string, string> = {
  ER_DUP_ENTRY: "23505",
  ER_NO_REFERENCED_ROW: "23503",
  ER_NO_REFERENCED_ROW_2: "23503",
  ER_ROW_IS_REFERENCED: "23503",
  ER_ROW_IS_REFERENCED_2: "23503",
  ER_CHECK_CONSTRAINT_VIOLATED: "23514",
  ER_SIGNAL_EXCEPTION: "23514",
};

function toDbError(err: any): DbError {
  // Last line of defence for a column COLUMN_RULES does not list: keep the
  // raw MySQL wording out of the UI.
  if (err?.code === "ER_DATA_TOO_LONG") {
    return { message: "One of the values is too long to save.", code: "22001" };
  }
  // Unique code indexes from 005_unique_codes.sql; the services check first,
  // so this only fires when two people save the same code at the same moment.
  if (err?.code === "ER_DUP_ENTRY" && /_code_key/.test(err?.sqlMessage || "")) {
    return { message: "That code is already used here. Choose a different code.", code: "23505" };
  }
  return {
    message: err?.sqlMessage || err?.message || "Database error",
    code: MYSQL_TO_PG_CODES[err?.code] || err?.code,
  };
}

function compare(column: string, operator: string, value: any): Condition {
  if (operator === "in") {
    const values = Array.isArray(value) ? value : [];
    // PostgREST returns no rows for an empty IN list.
    if (values.length === 0) return { sql: "0 = 1", params: [] };
    return { sql: `${ident(column)} IN (${values.map(() => "?").join(", ")})`, params: values.map(toDbValue) };
  }
  if (operator === "is") {
    if (value === null || value === "null") return { sql: `${ident(column)} IS NULL`, params: [] };
    if (value === true || value === "true") return { sql: `${ident(column)} IS TRUE`, params: [] };
    if (value === false || value === "false") return { sql: `${ident(column)} IS FALSE`, params: [] };
    throw new Error(`Unsupported .is() value: ${value}`);
  }
  const sqlOperator: Record<string, string> = {
    eq: "=",
    neq: "<>",
    gt: ">",
    gte: ">=",
    lt: "<",
    lte: "<=",
    ilike: "LIKE",
  };
  if (!sqlOperator[operator]) throw new Error(`Unsupported filter operator: ${operator}`);
  return { sql: `${ident(column)} ${sqlOperator[operator]} ?`, params: [toDbValue(value)] };
}

/** PostgREST logic-tree syntax: "a.eq.1,b.in.(x,y)". */
function parseOr(expression: string): Condition {
  const terms = splitTopLevel(expression).map((term) => {
    const firstDot = term.indexOf(".");
    const secondDot = term.indexOf(".", firstDot + 1);
    const column = term.slice(0, firstDot);
    const operator = term.slice(firstDot + 1, secondDot);
    const raw = term.slice(secondDot + 1);
    const value =
      operator === "in" ? raw.replace(/^\(|\)$/g, "").split(",").map((v) => v.trim()).filter(Boolean) : raw;
    return compare(column, operator, value);
  });
  return {
    sql: `(${terms.map((t) => t.sql).join(" OR ")})`,
    params: terms.flatMap((t) => t.params),
  };
}

/**
 * TData mirrors supabase-js: rows are `any[]`, and single() / maybeSingle()
 * narrow the result to one `any` row.
 */
export class QueryBuilder<TData = any[]> implements PromiseLike<DbResult<TData>> {
  private operation: Operation = "select";
  private selectSpec = "*";
  private returning = false;
  private countOnly = false;
  private payload: Record<string, any> | Record<string, any>[] = {};
  private conditions: Condition[] = [];
  private orders: { column: string; ascending: boolean }[] = [];
  private rowLimit?: number;
  private singleMode: "none" | "single" | "maybe" = "none";

  constructor(private readonly db: Db, private readonly table: string) {
    ident(table);
  }

  select(columns = "*", options?: { count?: "exact"; head?: boolean }): this {
    this.selectSpec = columns;
    if (this.operation === "select") {
      this.countOnly = !!(options?.count && options?.head);
    } else {
      this.returning = true;
    }
    return this;
  }

  insert(values: Record<string, any> | Record<string, any>[]): this {
    this.operation = "insert";
    this.payload = values;
    return this;
  }

  upsert(values: Record<string, any> | Record<string, any>[]): this {
    this.operation = "upsert";
    this.payload = values;
    return this;
  }

  update(values: Record<string, any>): this {
    this.operation = "update";
    this.payload = values;
    return this;
  }

  delete(): this {
    this.operation = "delete";
    return this;
  }

  eq(column: string, value: any): this {
    return this.where(column, "eq", value);
  }
  neq(column: string, value: any): this {
    return this.where(column, "neq", value);
  }
  gt(column: string, value: any): this {
    return this.where(column, "gt", value);
  }
  gte(column: string, value: any): this {
    return this.where(column, "gte", value);
  }
  lt(column: string, value: any): this {
    return this.where(column, "lt", value);
  }
  lte(column: string, value: any): this {
    return this.where(column, "lte", value);
  }
  in(column: string, values: readonly any[]): this {
    return this.where(column, "in", values);
  }
  is(column: string, value: any): this {
    return this.where(column, "is", value);
  }
  ilike(column: string, pattern: string): this {
    return this.where(column, "ilike", pattern);
  }

  or(expression: string): this {
    this.conditions.push(parseOr(expression));
    return this;
  }

  order(column: string, options?: { ascending?: boolean }): this {
    ident(column);
    this.orders.push({ column, ascending: options?.ascending ?? true });
    return this;
  }

  limit(count: number): this {
    this.rowLimit = count;
    return this;
  }

  single(): QueryBuilder<any> {
    this.singleMode = "single";
    return this as QueryBuilder<any>;
  }

  maybeSingle(): QueryBuilder<any> {
    this.singleMode = "maybe";
    return this as QueryBuilder<any>;
  }

  then<TResult1 = DbResult<TData>, TResult2 = never>(
    onfulfilled?: ((value: DbResult<TData>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return (this.execute() as Promise<DbResult<TData>>).then(onfulfilled, onrejected);
  }

  // ---------------------------------------------------------------------------

  private where(column: string, operator: string, value: any): this {
    this.conditions.push(compare(column, operator, value));
    return this;
  }

  private whereClause(): Condition {
    if (this.conditions.length === 0) return { sql: "", params: [] };
    return {
      sql: ` WHERE ${this.conditions.map((c) => c.sql).join(" AND ")}`,
      params: this.conditions.flatMap((c) => c.params),
    };
  }

  /** Postgres sorts NULLs last ascending and first descending; MySQL does the opposite. */
  private orderClause(): string {
    if (this.orders.length === 0) return "";
    return ` ORDER BY ${this.orders
      .map(({ column, ascending }) =>
        ascending
          ? `${ident(column)} IS NULL, ${ident(column)} ASC`
          : `${ident(column)} IS NULL DESC, ${ident(column)} DESC`
      )
      .join(", ")}`;
  }

  private async execute(): Promise<DbResult> {
    try {
      let rows: any[] | null;
      switch (this.operation) {
        case "select":
          if (this.countOnly) {
            const where = this.whereClause();
            const [result] = await this.db.query(`SELECT COUNT(*) AS c FROM ${ident(this.table)}${where.sql}`, where.params);
            return { data: null, error: null, count: Number(result[0].c) };
          }
          rows = await this.runSelect();
          break;
        case "insert":
        case "upsert":
          rows = await this.runInsert();
          break;
        case "update":
          rows = await this.runUpdate();
          break;
        case "delete":
          rows = await this.runDelete();
          break;
      }
      return this.shape(rows);
    } catch (err) {
      return { data: null, error: toDbError(err), count: null };
    }
  }

  private shape(rows: any[] | null): DbResult {
    if (this.singleMode === "none" || rows === null) return { data: rows, error: null, count: null };

    if (rows.length === 1) return { data: rows[0], error: null, count: null };
    if (rows.length === 0 && this.singleMode === "maybe") return { data: null, error: null, count: null };
    return {
      data: null,
      error: {
        message: `JSON object requested, multiple (or no) rows returned (${rows.length} rows)`,
        code: "PGRST116",
      },
      count: null,
    };
  }

  private async runSelect(): Promise<any[]> {
    const where = this.whereClause();
    const limit = this.rowLimit !== undefined ? ` LIMIT ${Math.max(0, Math.floor(this.rowLimit))}` : "";
    return this.db.selectTree(this.table, parseSelect(this.selectSpec), where.sql + this.orderClause() + limit, where.params);
  }

  private async runInsert(): Promise<any[] | null> {
    const input = Array.isArray(this.payload) ? this.payload : [this.payload];
    if (input.length === 0) return this.returning ? [] : null;

    const generatedKey = GENERATED_UUID_KEYS[this.table];
    const rows = input.map((row) => {
      const entries = definedEntries(row);
      if (generatedKey && !entries.some(([key]) => key === generatedKey)) {
        entries.unshift([generatedKey, crypto.randomUUID()]);
      }
      return Object.fromEntries(entries);
    });
    rows.forEach((row) => assertRowFits(this.table, row));

    const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
    const params: any[] = [];
    const tuples = rows.map((row) => {
      const placeholders = columns.map((column) => {
        if (!(column in row)) return "DEFAULT";
        params.push(toDbValue(row[column]));
        return "?";
      });
      return `(${placeholders.join(", ")})`;
    });

    let sql = `INSERT INTO ${ident(this.table)} (${columns.map(ident).join(", ")}) VALUES ${tuples.join(", ")}`;
    if (this.operation === "upsert") {
      const primaryKey = PRIMARY_KEYS[this.table] || [];
      const updatable = columns.filter((column) => !primaryKey.includes(column));
      sql += ` AS new ON DUPLICATE KEY UPDATE ${(updatable.length ? updatable : primaryKey)
        .map((column) => `${ident(column)} = new.${ident(column)}`)
        .join(", ")}`;
    }

    await this.db.query(sql, params);

    if (!this.returning) return null;
    return this.selectByPrimaryKeys(rows);
  }

  private async runUpdate(): Promise<any[] | null> {
    const entries = definedEntries(this.payload as Record<string, any>);
    assertRowFits(this.table, Object.fromEntries(entries));
    const where = this.whereClause();
    if (!where.sql) throw new Error("UPDATE requires a WHERE clause");

    // Resolve the target rows first: the update may change the very columns
    // the filter matched on, so re-running the filter afterwards could miss them.
    const keyRows = this.returning ? await this.matchingPrimaryKeys(where) : null;
    if (keyRows && keyRows.length === 0) return [];

    if (entries.length > 0) {
      const set = entries.map(([column]) => `${ident(column)} = ?`).join(", ");
      await this.db.query(
        `UPDATE ${ident(this.table)} SET ${set}${where.sql}`,
        [...entries.map(([, value]) => toDbValue(value)), ...where.params]
      );
    }

    if (!keyRows) return null;
    return this.selectByPrimaryKeys(keyRows);
  }

  private async runDelete(): Promise<any[] | null> {
    const where = this.whereClause();
    if (!where.sql) throw new Error("DELETE requires a WHERE clause");

    const doomed = this.returning ? await this.db.selectTree(this.table, parseSelect(this.selectSpec), where.sql, where.params) : null;
    await this.db.query(`DELETE FROM ${ident(this.table)}${where.sql}`, where.params);
    return doomed;
  }

  private async matchingPrimaryKeys(where: Condition): Promise<Record<string, any>[]> {
    const primaryKey = PRIMARY_KEYS[this.table];
    const [rows] = await this.db.query(
      `SELECT ${primaryKey.map(ident).join(", ")} FROM ${ident(this.table)}${where.sql}`,
      where.params
    );
    return rows;
  }

  /** Re-read written rows (MySQL has no RETURNING), in the order they were written. */
  private async selectByPrimaryKeys(keyRows: Record<string, any>[]): Promise<any[]> {
    const primaryKey = PRIMARY_KEYS[this.table];
    const tuple = `(${primaryKey.map(ident).join(", ")})`;
    const placeholders = keyRows.map(() => `(${primaryKey.map(() => "?").join(", ")})`).join(", ");
    const params = keyRows.flatMap((row) => primaryKey.map((column) => row[column]));

    const nodes = parseSelect(this.selectSpec);
    const rows = await this.db.selectTree(this.table, nodes, ` WHERE ${tuple} IN (${placeholders})`, params, primaryKey);

    const keyOf = (row: Record<string, any>) => primaryKey.map((column) => String(row[column])).join("\u0000");
    const position = new Map(keyRows.map((row, index) => [keyOf(row), index]));
    const sorted = rows
      .map((row) => ({ row, index: position.get(keyOf(row._pk ?? row)) ?? 0 }))
      .sort((a, b) => a.index - b.index)
      .map(({ row }) => row);
    for (const row of sorted) delete row._pk;
    return sorted;
  }
}

// -----------------------------------------------------------------------------
// Db
// -----------------------------------------------------------------------------

export class Db {
  constructor(private readonly pool: Pool) {}

  from(table: string): QueryBuilder {
    return new QueryBuilder(this, table);
  }

  /** Raw parameterized query. Rows come back already type-cast. */
  async query(sql: string, params: any[] = []): Promise<[any, FieldPacket[]]> {
    return this.pool.query(sql, params.map(toDbValue)) as Promise<[any, FieldPacket[]]>;
  }

  async execute(sql: string, params: any[] = []): Promise<ResultSetHeader> {
    const [result] = await this.pool.query<ResultSetHeader>(sql, params.map(toDbValue));
    return result;
  }

  /**
   * Next claim / validation number for a project (replaces the Postgres
   * next_project_counter() function). LAST_INSERT_ID(expr) makes the new value
   * readable on this connection, so both statements must share one connection.
   */
  async nextProjectCounter(projectId: string, kind: "claim" | "validation"): Promise<number> {
    const column = kind === "claim" ? "claim_seq" : kind === "validation" ? "validation_seq" : null;
    if (!column) throw new Error(`next_project_counter: unknown kind ${kind}`);

    const connection = await this.pool.getConnection();
    try {
      await connection.query(
        `INSERT INTO project_counters (project_id, ${column}) VALUES (?, LAST_INSERT_ID(1))
         ON DUPLICATE KEY UPDATE ${column} = LAST_INSERT_ID(${column} + 1)`,
        [projectId]
      );
      const [rows] = await connection.query<any[]>("SELECT LAST_INSERT_ID() AS value");
      return Number(rows[0].value);
    } finally {
      connection.release();
    }
  }

  /**
   * SELECT with PostgREST-style many-to-one embeds. Embedded rows are fetched in
   * one extra query per embed (WHERE id IN ...) and attached as objects, or null
   * when the reference is empty. Foreign-key columns pulled in only to resolve
   * an embed are removed from the output again.
   */
  async selectTree(
    table: string,
    nodes: SelectNode[],
    tail: string,
    params: any[],
    keepKeysAs?: string[]
  ): Promise<any[]> {
    const requested = new Set<string>();
    let star = false;
    const embeds: { node: EmbedNode; column: string }[] = [];

    for (const node of nodes) {
      if ("column" in node) {
        if (node.column === "*") star = true;
        else requested.add(node.column);
      } else {
        embeds.push({ node: node.embed, column: resolveForeignKey(table, node.embed.table, node.embed.hint) });
      }
    }

    const helperColumns = [...embeds.map((e) => e.column), ...(keepKeysAs || [])].filter(
      (column) => !star && !requested.has(column)
    );
    const columns = star ? ["*"] : [...requested, ...helperColumns];
    const columnSql = columns.map((c) => (c === "*" ? "*" : ident(c))).join(", ") || "1";

    const [rows] = await this.query(`SELECT ${columnSql} FROM ${ident(table)}${tail}`, params);
    const result: any[] = rows as any[];

    for (const { node, column } of embeds) {
      const ids = Array.from(new Set(result.map((row) => row[column]).filter((id) => id !== null && id !== undefined)));
      const related = ids.length
        ? await this.selectTree(
            node.table,
            node.children,
            ` WHERE \`id\` IN (${ids.map(() => "?").join(", ")})`,
            ids,
            ["id"]
          )
        : [];
      const byId = new Map(related.map((row) => [row._pk?.id ?? row.id, row]));
      for (const row of result) {
        const match = byId.get(row[column]);
        row[node.alias] = match ? stripHelper(match) : null;
      }
    }

    for (const row of result) {
      if (keepKeysAs) row._pk = Object.fromEntries(keepKeysAs.map((column) => [column, row[column]]));
      for (const column of helperColumns) delete row[column];
    }
    return result;
  }

  async end(): Promise<void> {
    await this.pool.end();
  }
}

function stripHelper(row: any): any {
  const { _pk, ...rest } = row;
  return rest;
}

export const db = new Db(pool);
export default db;
