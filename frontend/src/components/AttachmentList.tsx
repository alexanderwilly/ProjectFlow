"use client";

import React, { useState } from "react";
import { FileText, ImageIcon, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import {
  AttachmentRecord,
  formatFileSize,
  getAttachmentUrl,
  isImage,
} from "@/lib/attachments";
import styles from "./AttachmentList.module.css";

interface AttachmentListProps {
  projectId: string;
  attachments?: AttachmentRecord[] | null;
  emptyText?: string;
  compact?: boolean;
}

/**
 * Read-only evidence viewer. The bucket is private, so each file is opened via
 * a signed URL fetched on click rather than a stored link.
 */
export default function AttachmentList({
  projectId,
  attachments,
  emptyText,
  compact,
}: AttachmentListProps) {
  const [openingId, setOpeningId] = useState<string | null>(null);
  const items = attachments || [];

  if (items.length === 0) {
    return emptyText ? <p className={styles.empty}>{emptyText}</p> : null;
  }

  const open = async (attachment: AttachmentRecord) => {
    if (openingId) return;
    setOpeningId(attachment.id);
    try {
      const url = await getAttachmentUrl(projectId, attachment.id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err: unknown) {
      const apiMessage =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(
        apiMessage || (err as Error)?.message || "Could not open this attachment."
      );
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <ul className={`${styles.list} ${compact ? styles.listCompact : ""}`}>
      {items.map((attachment) => (
        <li key={attachment.id}>
          <button
            type="button"
            className={styles.item}
            onClick={() => open(attachment)}
            disabled={openingId === attachment.id}
            title={`Open ${attachment.file_name}`}
          >
            {isImage(attachment.mime_type) ? (
              <ImageIcon size={14} className={styles.icon} />
            ) : (
              <FileText size={14} className={styles.icon} />
            )}
            <span className={styles.name}>{attachment.file_name}</span>
            <span className={styles.size}>{formatFileSize(attachment.size_bytes)}</span>
            {openingId === attachment.id ? (
              <Loader2 size={13} className={styles.spinner} />
            ) : (
              <ExternalLink size={13} className={styles.openIcon} />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
