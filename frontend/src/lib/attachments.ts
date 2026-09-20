import { api } from "@/app/api/axios";

/**
 * Client half of the evidence upload.
 *
 * File bytes never go through the API: it authorises the upload and hands back
 * signed URLs, the browser PUTs straight to Storage, and only the resulting
 * paths are posted with the claim or validation. The limits below mirror the
 * API's allowlist and the bucket's own settings — they are a courtesy to the
 * user, never the enforcement point.
 */

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 5;

export const ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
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

/** For the file input's `accept` attribute. */
export const ACCEPT_ATTRIBUTE = ALLOWED_MIME_TYPES.join(",");

export interface AttachmentRecord {
  id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path?: string;
  uploaded_by?: string | null;
  created_at?: string | null;
  is_image?: boolean;
}

export interface UploadedAttachment {
  path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
}

interface UploadTarget {
  path: string;
  signed_url: string;
  token: string;
  file_name: string;
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isImage(mimeType?: string | null): boolean {
  return typeof mimeType === "string" && mimeType.startsWith("image/");
}

/** Returns an error message, or null when the file is acceptable. */
export function validateFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return `"${file.name}" is not an accepted file type. Attach images or documents only.`;
  }
  if (file.size <= 0) {
    return `"${file.name}" appears to be empty.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `"${file.name}" is larger than the ${MAX_FILE_BYTES / (1024 * 1024)} MB limit.`;
  }
  return null;
}

async function putToSignedUrl(target: UploadTarget, file: File): Promise<void> {
  const res = await fetch(target.signed_url, {
    method: "PUT",
    headers: { "content-type": file.type },
    body: file,
  });

  if (!res.ok) {
    throw new Error(`Failed to upload "${file.name}". Please try again.`);
  }
}

interface ReservedUpload {
  claim_no?: number;
  validation_no?: number;
  uploads: UploadTarget[];
}

async function reserveAndUpload(
  endpoint: string,
  files: File[]
): Promise<{ reserved: ReservedUpload | undefined; attachments: UploadedAttachment[] }> {
  const res = await api.post(endpoint, {
    files: files.map((f) => ({
      file_name: f.name,
      mime_type: f.type,
      size_bytes: f.size,
    })),
  });

  const data: ReservedUpload | undefined = res.data?.data;
  const targets: UploadTarget[] = data?.uploads || [];

  if (targets.length !== files.length) {
    throw new Error("The server did not authorise every file. Please try again.");
  }

  // Sequential rather than parallel: a handful of files at most, and a partial
  // failure leaves fewer orphans in the bucket.
  for (let i = 0; i < files.length; i++) {
    await putToSignedUrl(targets[i], files[i]);
  }

  return {
    reserved: data,
    attachments: targets.map((target, i) => ({
      path: target.path,
      file_name: files[i].name,
      mime_type: files[i].type,
      size_bytes: files[i].size,
    })),
  };
}

/**
 * Reserves a claim number, uploads the files, and returns what the claim
 * submission needs. Call with an empty list to skip straight past it.
 */
export async function uploadClaimAttachments(
  projectId: string,
  taskId: string,
  files: File[]
): Promise<{ claim_no?: number; attachments: UploadedAttachment[] }> {
  if (files.length === 0) return { attachments: [] };

  const { reserved, attachments } = await reserveAndUpload(
    `/projects/${projectId}/tasks/${taskId}/claims/upload-url`,
    files
  );

  return { claim_no: reserved?.claim_no, attachments };
}

/** Same for a validator note. The validation already has its number. */
export async function uploadValidationAttachments(
  projectId: string,
  validationId: string,
  files: File[]
): Promise<UploadedAttachment[]> {
  if (files.length === 0) return [];

  const { attachments } = await reserveAndUpload(
    `/projects/${projectId}/validations/${validationId}/upload-url`,
    files
  );

  return attachments;
}

/** The bucket is private, so every view goes through a short-lived signed URL. */
export async function getAttachmentUrl(projectId: string, attachmentId: string): Promise<string> {
  const res = await api.get(`/projects/${projectId}/attachments/${attachmentId}/url`);
  const url = res.data?.data?.url;
  if (!url) throw new Error("Could not open this attachment.");
  return url;
}
