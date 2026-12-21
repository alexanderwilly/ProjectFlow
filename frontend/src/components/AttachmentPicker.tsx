"use client";

import React, { useRef } from "react";
import { Paperclip, X, FileText, ImageIcon } from "lucide-react";
import { toast } from "react-toastify";
import {
  ACCEPT_ATTRIBUTE,
  MAX_FILES,
  MAX_FILE_BYTES,
  formatFileSize,
  isImage,
  validateFile,
} from "@/lib/attachments";
import styles from "./AttachmentPicker.module.css";

interface AttachmentPickerProps {
  label: string;
  hint?: string;
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
}

/**
 * Picks the files that will be uploaded when the surrounding form is submitted.
 * Validation here is a courtesy — the API and the bucket enforce the same rules.
 */
export default function AttachmentPicker({
  label,
  hint,
  files,
  onChange,
  disabled,
}: AttachmentPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    // Let the same file be picked again after being removed.
    e.target.value = "";
    if (picked.length === 0) return;

    const accepted: File[] = [];

    for (const file of picked) {
      const error = validateFile(file);
      if (error) {
        toast.error(error);
        continue;
      }
      if (files.some((f) => f.name === file.name && f.size === file.size)) {
        continue;
      }
      accepted.push(file);
    }

    const next = [...files, ...accepted];
    if (next.length > MAX_FILES) {
      toast.error(`You can attach at most ${MAX_FILES} files.`);
      onChange(next.slice(0, MAX_FILES));
      return;
    }

    onChange(next);
  };

  const removeAt = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerRow}>
        <label className={styles.label}>
          <Paperclip size={14} />
          <span>{label}</span>
        </label>
        <span className={styles.counter}>
          {files.length} / {MAX_FILES}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT_ATTRIBUTE}
        className={styles.hiddenInput}
        onChange={handleSelect}
        disabled={disabled}
      />

      <button
        type="button"
        className={styles.addBtn}
        onClick={() => inputRef.current?.click()}
        disabled={disabled || files.length >= MAX_FILES}
        title={
          files.length >= MAX_FILES
            ? `You can attach at most ${MAX_FILES} files`
            : "Choose images or documents"
        }
      >
        <Paperclip size={14} />
        <span>Choose files</span>
      </button>

      <span className={styles.hint}>
        {hint ||
          `Images and documents only (PNG, JPEG, WebP, GIF, PDF, Word, Excel, PowerPoint, CSV, TXT) — up to ${
            MAX_FILE_BYTES / (1024 * 1024)
          } MB each.`}
      </span>

      {files.length > 0 && (
        <ul className={styles.fileList}>
          {files.map((file, index) => (
            <li key={`${file.name}-${file.size}-${index}`} className={styles.fileRow}>
              {isImage(file.type) ? (
                <ImageIcon size={14} className={styles.fileIcon} />
              ) : (
                <FileText size={14} className={styles.fileIcon} />
              )}
              <span className={styles.fileName} title={file.name}>
                {file.name}
              </span>
              <span className={styles.fileSize}>{formatFileSize(file.size)}</span>
              <button
                type="button"
                className={styles.removeBtn}
                onClick={() => removeAt(index)}
                disabled={disabled}
                aria-label={`Remove ${file.name}`}
                title="Remove"
              >
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
