import { SupabaseClient } from "@supabase/supabase-js";

/**
 * Evidence attached to claims and validator notes.
 *
 * File bytes never pass through this API. The browser asks for a signed upload
 * URL, uploads straight to Storage, then posts back the paths it was given; the
 * write path re-derives the expected prefix and refuses anything outside it, so
 * a client cannot register a row pointing at somebody else's file.
 *
 * Layout in the private "projectflow" bucket (IDs only — names live in the
 * database, so renaming a project/job/task never orphans a file):
 *
 *   projects/{project_id}/{job_id}/{task_id}/claims/ClaimNo{n}/{uuid}-{file}
 *   projects/{project_id}/{job_id}/{task_id}/validator_notes/ValidationNo{n}/{uuid}-{file}
 *
 * The leading "projects/" keeps the bucket root a set of named namespaces
 * rather than a pile of raw project UUIDs sitting next to "templates/". It also
 * gives anything added later (exports, avatars) an obvious home, and gives a
 * stable prefix to write storage policies against.
 */

export const EVIDENCE_BUCKET = "projectflow";

/** Mirrors the file_size_limit and allowed_mime_types set on the bucket itself. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES_PER_ITEM = 5;

export const ALLOWED_MIME_TYPES: readonly string[] = [
  // Images
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  // Documents
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
];

export interface UploadRequestFile {
  file_name: string;
  mime_type: string;
  size_bytes: number;
}

export interface AttachmentInput {
  path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
}

export interface UploadTarget {
  path: string;
  signed_url: string;
  token: string;
  file_name: string;
}

export interface AttachmentRecord {
  id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  uploaded_by?: string | null;
  created_at?: string | null;
  is_image: boolean;
}

function badRequest(message: string): Error {
  const err: any = new Error(message);
  err.statusCode = 400;
  return err;
}

export class EvidenceService {
  private supabaseClient: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabaseClient = supabaseClient;
  }

  // ---------------------------------------------------------------------------
  // Paths
  // ---------------------------------------------------------------------------

  /**
   * Strips everything that could break a storage path or escape a directory,
   * and caps the length. The original name is kept verbatim in the database.
   */
  static safeFileName(name: string): string {
    const trimmed = (name || "").trim().replace(/^.*[\\/]/, "");
    const cleaned = trimmed
      .normalize("NFKD")
      .replace(/[^A-Za-z0-9._-]+/g, "-")
      .replace(/-{2,}/g, "-")
      .replace(/^[-.]+/, "")
      .slice(0, 100);
    return cleaned || "file";
  }

  /** Everything belonging to a project lives under this one namespace. */
  static readonly EVIDENCE_ROOT = "projects";

  private static taskPrefix(projectId: string, jobId: string, taskId: string): string {
    return `${EvidenceService.EVIDENCE_ROOT}/${projectId}/${jobId}/${taskId}`;
  }

  static claimPrefix(projectId: string, jobId: string, taskId: string, claimNo: number): string {
    return `${EvidenceService.taskPrefix(projectId, jobId, taskId)}/claims/ClaimNo${claimNo}`;
  }

  static validationPrefix(projectId: string, jobId: string, taskId: string, validationNo: number): string {
    return `${EvidenceService.taskPrefix(projectId, jobId, taskId)}/validator_notes/ValidationNo${validationNo}`;
  }

  // ---------------------------------------------------------------------------
  // Validation
  // ---------------------------------------------------------------------------

  /** Rejects too many files, disallowed types, and over-size or empty files. */
  assertFilesAllowed(files: UploadRequestFile[]): void {
    if (!Array.isArray(files) || files.length === 0) {
      throw badRequest("At least one file is required.");
    }

    if (files.length > MAX_FILES_PER_ITEM) {
      throw badRequest(`You can attach at most ${MAX_FILES_PER_ITEM} files.`);
    }

    for (const file of files) {
      const name = (file?.file_name || "").trim();
      if (!name) {
        throw badRequest("Every attachment needs a file name.");
      }

      if (!ALLOWED_MIME_TYPES.includes(file?.mime_type)) {
        throw badRequest(
          `"${name}" is not an accepted file type. Only images (PNG, JPEG, WebP, GIF) and documents (PDF, Word, Excel, PowerPoint, CSV, TXT) are allowed.`
        );
      }

      const size = Number(file?.size_bytes);
      if (!Number.isFinite(size) || size <= 0) {
        throw badRequest(`"${name}" appears to be empty.`);
      }

      if (size > MAX_FILE_BYTES) {
        throw badRequest(`"${name}" is larger than the ${MAX_FILE_BYTES / (1024 * 1024)} MB limit.`);
      }
    }
  }

  /**
   * The client hands back the paths it was issued. Re-derive the prefix from
   * data the client does not control and refuse anything outside it, so a
   * tampered request cannot attach a file belonging to another task.
   */
  assertPathsWithinPrefix(prefix: string, attachments: AttachmentInput[]): void {
    for (const attachment of attachments) {
      const path = (attachment?.path || "").trim();
      if (!path.startsWith(`${prefix}/`) || path.includes("..")) {
        throw badRequest("Attachment path does not belong to this item.");
      }
    }
  }

  /** Optional single URL; anything that is not http(s) is rejected. */
  static normalizeProofLink(link?: string | null): string | null {
    const trimmed = (link || "").trim();
    if (!trimmed) return null;

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw badRequest("Proof link must be a valid URL starting with http:// or https://");
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw badRequest("Proof link must be a valid URL starting with http:// or https://");
    }

    return trimmed;
  }

  // ---------------------------------------------------------------------------
  // Counters
  // ---------------------------------------------------------------------------

  /**
   * Per-project claim/validation numbering. Backed by a row lock in Postgres —
   * `select max(n) + 1` would hand two concurrent submissions the same number.
   */
  async nextCounter(projectId: string, kind: "claim" | "validation"): Promise<number> {
    const { data, error } = await this.supabaseClient.rpc("next_project_counter", {
      p_project_id: projectId,
      p_kind: kind,
    });

    if (error || data === null || data === undefined) {
      throw new Error(error?.message || `Failed to allocate the next ${kind} number.`);
    }

    return Number(data);
  }

  // ---------------------------------------------------------------------------
  // Upload / download
  // ---------------------------------------------------------------------------

  async createUploadTargets(prefix: string, files: UploadRequestFile[]): Promise<UploadTarget[]> {
    const targets: UploadTarget[] = [];

    for (const file of files) {
      const path = `${prefix}/${crypto.randomUUID()}-${EvidenceService.safeFileName(file.file_name)}`;
      const { data, error } = await this.supabaseClient.storage
        .from(EVIDENCE_BUCKET)
        .createSignedUploadUrl(path);

      if (error || !data) {
        throw new Error(error?.message || "Failed to prepare the file upload.");
      }

      targets.push({
        path,
        signed_url: data.signedUrl,
        token: data.token,
        file_name: file.file_name,
      });
    }

    return targets;
  }

  /** Short-lived read URL — the bucket is private, so nothing is publicly reachable. */
  async createDownloadUrl(storagePath: string, expiresInSeconds = 300): Promise<string> {
    const { data, error } = await this.supabaseClient.storage
      .from(EVIDENCE_BUCKET)
      .createSignedUrl(storagePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new Error(error?.message || "Failed to create a download link for this attachment.");
    }

    return data.signedUrl;
  }

  /** Best-effort cleanup, used when a write fails after files are already up. */
  async removeObjects(paths: string[]): Promise<void> {
    if (paths.length === 0) return;
    try {
      await this.supabaseClient.storage.from(EVIDENCE_BUCKET).remove(paths);
    } catch (error) {
      console.error("Failed to clean up orphaned attachments:", error);
    }
  }

  // ---------------------------------------------------------------------------
  // Records
  // ---------------------------------------------------------------------------

  async recordAttachments(params: {
    projectId: string;
    claimId?: string;
    validationId?: string;
    uploadedBy: string;
    attachments: AttachmentInput[];
  }): Promise<void> {
    const { projectId, claimId, validationId, uploadedBy, attachments } = params;
    if (!attachments || attachments.length === 0) return;

    const rows = attachments.map((a) => ({
      project_id: projectId,
      claim_id: claimId ?? null,
      validation_id: validationId ?? null,
      storage_path: a.path,
      file_name: a.file_name,
      mime_type: a.mime_type,
      size_bytes: Math.round(Number(a.size_bytes)),
      uploaded_by: uploadedBy,
    }));

    const { error } = await this.supabaseClient.from("attachments").insert(rows);

    if (error) {
      // The files are already in the bucket; drop them so nothing is orphaned.
      await this.removeObjects(attachments.map((a) => a.path));
      throw new Error(error.message || "Failed to record the attachments.");
    }
  }

  private static toRecord(row: any): AttachmentRecord {
    return {
      id: row.id,
      file_name: row.file_name,
      mime_type: row.mime_type,
      size_bytes: Number(row.size_bytes) || 0,
      storage_path: row.storage_path,
      uploaded_by: row.uploaded_by ?? null,
      created_at: row.created_at ?? null,
      is_image: typeof row.mime_type === "string" && row.mime_type.startsWith("image/"),
    };
  }

  /** Attachments for many claims at once, grouped by claim id. */
  async mapByClaimIds(claimIds: string[]): Promise<Map<string, AttachmentRecord[]>> {
    return this.mapByOwner("claim_id", claimIds);
  }

  /** Attachments for many validations at once, grouped by validation id. */
  async mapByValidationIds(validationIds: string[]): Promise<Map<string, AttachmentRecord[]>> {
    return this.mapByOwner("validation_id", validationIds);
  }

  private async mapByOwner(
    column: "claim_id" | "validation_id",
    ownerIds: string[]
  ): Promise<Map<string, AttachmentRecord[]>> {
    const grouped = new Map<string, AttachmentRecord[]>();
    const ids = Array.from(new Set((ownerIds || []).filter(Boolean)));
    if (ids.length === 0) return grouped;

    const { data, error } = await this.supabaseClient
      .from("attachments")
      .select("id, claim_id, validation_id, storage_path, file_name, mime_type, size_bytes, uploaded_by, created_at")
      .in(column, ids)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Failed to fetch attachments:", error.message);
      return grouped;
    }

    for (const row of data || []) {
      const key = (row as any)[column];
      if (!key) continue;
      const list = grouped.get(key) || [];
      list.push(EvidenceService.toRecord(row));
      grouped.set(key, list);
    }

    return grouped;
  }
}

export default EvidenceService;
