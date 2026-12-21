import { createHmac, timingSafeEqual } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

/**
 * Local-disk replacement for the private Supabase Storage bucket.
 *
 * The flow is unchanged from the browser's point of view: the API hands out a
 * short-lived signed URL, the browser PUTs the file to it (or opens it to
 * download), and object paths are the same "projects/…" / "templates/…" keys
 * stored in attachments.storage_path. The URLs are relative (/api/files/…), so
 * they travel through the Next.js /api rewrite like every other API call.
 *
 * A token is base64url(JSON {op, path, exp}) + "." + HMAC-SHA256 of that
 * payload, keyed with STORAGE_SIGNING_SECRET. Nothing about a token is stored.
 */

/** Same validity Supabase gives signed upload URLs. */
const UPLOAD_TTL_SECONDS = 2 * 60 * 60;

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

type TokenOp = "upload" | "download";

interface TokenPayload {
  op: TokenOp;
  path: string;
  exp: number;
}

export class StorageError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export class LocalStorage {
  private readonly root: string;
  private readonly secret: string;

  constructor(
    root = process.env.STORAGE_DIR || "./storage/projectflow",
    secret = process.env.STORAGE_SIGNING_SECRET || ""
  ) {
    this.root = path.resolve(root);
    this.secret = secret;
    if (!this.secret) {
      console.warn("Warning: STORAGE_SIGNING_SECRET is not defined; file upload and download links will be refused.");
    }
  }

  // ---------------------------------------------------------------------------
  // Signed URLs
  // ---------------------------------------------------------------------------

  createSignedUploadUrl(objectPath: string): { signedUrl: string; token: string } {
    this.resolve(objectPath);
    const token = this.sign({ op: "upload", path: objectPath, exp: this.expiry(UPLOAD_TTL_SECONDS) });
    return { signedUrl: `/api/files/upload?token=${token}`, token };
  }

  /** Like Supabase, refuses to sign a link to an object that does not exist. */
  async createSignedUrl(objectPath: string, expiresInSeconds: number): Promise<string> {
    const absolute = this.resolve(objectPath);
    const info = await stat(absolute).catch(() => null);
    if (!info?.isFile()) {
      throw new StorageError("Object not found", 404);
    }
    const token = this.sign({ op: "download", path: objectPath, exp: this.expiry(expiresInSeconds) });
    return `/api/files/download?token=${token}`;
  }

  // ---------------------------------------------------------------------------
  // Objects
  // ---------------------------------------------------------------------------

  /**
   * Stores the body of a signed upload. Objects are write-once (Supabase's
   * signed uploads do not overwrite either), and the write goes to a temp file
   * first so a failed upload never leaves a half-written object behind.
   */
  async putFromToken(token: string, body: Buffer, contentType: string, allowedTypes: readonly string[], maxBytes: number): Promise<string> {
    const { path: objectPath } = this.verify(token, "upload");
    const mimeType = (contentType || "").split(";")[0].trim().toLowerCase();

    if (!allowedTypes.includes(mimeType)) {
      throw new StorageError("This file type is not accepted.", 415);
    }
    if (!Buffer.isBuffer(body) || body.length === 0) {
      throw new StorageError("The uploaded file is empty.", 400);
    }
    if (body.length > maxBytes) {
      throw new StorageError("The uploaded file is too large.", 413);
    }

    const absolute = this.resolve(objectPath);
    if (await stat(absolute).catch(() => null)) {
      throw new StorageError("The resource already exists", 409);
    }

    await mkdir(path.dirname(absolute), { recursive: true });
    const temp = `${absolute}.${process.pid}.${Date.now()}.part`;
    try {
      await writeFile(temp, body, { flag: "wx" });
      await rename(temp, absolute);
    } catch (error) {
      await rm(temp, { force: true });
      throw error;
    }
    return objectPath;
  }

  /** Writes an object directly (setup scripts, e.g. the user template). */
  async put(objectPath: string, body: Buffer): Promise<void> {
    const absolute = this.resolve(objectPath);
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, body);
  }

  async openFromToken(token: string): Promise<{
    stream: NodeJS.ReadableStream;
    size: number;
    contentType: string;
    fileName: string;
  }> {
    const { path: objectPath } = this.verify(token, "download");
    const absolute = this.resolve(objectPath);
    const info = await stat(absolute).catch(() => null);
    if (!info?.isFile()) {
      throw new StorageError("Object not found", 404);
    }

    const baseName = path.posix.basename(objectPath);
    return {
      stream: createReadStream(absolute),
      size: info.size,
      contentType: CONTENT_TYPES[path.extname(baseName).toLowerCase()] || "application/octet-stream",
      // Evidence objects are named "{uuid}-{file}"; offer the file part.
      fileName: baseName.replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i, ""),
    };
  }

  async remove(objectPaths: string[]): Promise<void> {
    for (const objectPath of objectPaths) {
      await rm(this.resolve(objectPath), { force: true });
    }
  }

  // ---------------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------------

  /** Maps an object key to a file under the root, refusing anything that escapes it. */
  private resolve(objectPath: string): string {
    const key = String(objectPath || "");
    if (!key || key.includes("\0") || key.includes("\\") || path.posix.isAbsolute(key) || key.split("/").includes("..")) {
      throw new StorageError("Invalid object path", 400);
    }
    const absolute = path.resolve(this.root, ...key.split("/"));
    if (!absolute.startsWith(this.root + path.sep)) {
      throw new StorageError("Invalid object path", 400);
    }
    return absolute;
  }

  private expiry(seconds: number): number {
    return Math.floor(Date.now() / 1000) + seconds;
  }

  private signature(encodedPayload: string): Buffer {
    return createHmac("sha256", this.secret).update(encodedPayload).digest();
  }

  private sign(payload: TokenPayload): string {
    if (!this.secret) throw new StorageError("File storage is not configured.", 500);
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    return `${encoded}.${this.signature(encoded).toString("base64url")}`;
  }

  private verify(token: string, op: TokenOp): TokenPayload {
    if (!this.secret) throw new StorageError("File storage is not configured.", 500);

    const [encoded, signature] = String(token || "").split(".");
    if (!encoded || !signature) throw new StorageError("Invalid or expired link.", 403);

    const expected = this.signature(encoded);
    const given = Buffer.from(signature, "base64url");
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      throw new StorageError("Invalid or expired link.", 403);
    }

    let payload: TokenPayload;
    try {
      payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    } catch {
      throw new StorageError("Invalid or expired link.", 403);
    }

    if (payload.op !== op || typeof payload.path !== "string" || payload.exp < Math.floor(Date.now() / 1000)) {
      throw new StorageError("Invalid or expired link.", 403);
    }
    return payload;
  }
}

export const storage = new LocalStorage();
export default storage;
