"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import {
  MAX_BULK_ROWS,
  SPREADSHEET_MIME_TYPES,
  USER_TEMPLATE_HEADERS,
  parseUserTemplate,
  type ParsedUserRow,
} from "@/lib/userTemplate";
import styles from "./BulkUploadUsersModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

interface BulkUploadUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after an import that created at least one user. */
  onImported?: () => void | Promise<void>;
}

interface BulkResult {
  created: Array<{ row: number; email: string; full_name: string; is_admin: boolean }>;
  skipped: Array<{ row: number; email: string; reason: string }>;
}

export default function BulkUploadUsersModal({
  isOpen,
  onClose,
  onImported,
}: BulkUploadUsersModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ParsedUserRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<BulkResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFileName("");
      setRows([]);
      setParseError(null);
      setIsParsing(false);
      setIsUploading(false);
      setResult(null);
    }
  }, [isOpen]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isUploading);

  if (!isOpen) return null;

  const handleSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file after a fix
    if (!file) return;

    setFileName(file.name);
    setRows([]);
    setResult(null);
    setParseError(null);

    const looksLikeSpreadsheet =
      SPREADSHEET_MIME_TYPES.includes(file.type) || /\.xlsx$/i.test(file.name);
    if (!looksLikeSpreadsheet) {
      setParseError("Please choose an .xlsx file created from the template.");
      return;
    }

    setIsParsing(true);
    try {
      const parsed = await parseUserTemplate(file);
      setRows(parsed.rows);
    } catch (err: unknown) {
      setParseError((err as Error)?.message || "That file could not be read.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleUpload = async () => {
    if (rows.length === 0 || isUploading) return;

    setIsUploading(true);
    try {
      const res = await api.post("/users/bulk", { rows });
      const data: BulkResult = res.data?.data || { created: [], skipped: [] };
      setResult(data);

      if (data.created.length > 0) {
        toast.success(
          `${data.created.length} user(s) created${
            data.skipped.length > 0 ? `, ${data.skipped.length} skipped` : ""
          }.`
        );
        if (onImported) await onImported();
      } else {
        toast.error("No users were created — see the reasons below.");
      }
    } catch (err: unknown) {
      const apiMessage = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message;
      toast.error(apiMessage || (err as Error)?.message || "Failed to import users.");
    } finally {
      setIsUploading(false);
    }
  };

  const isBusy = isParsing || isUploading;

  return (
    <div
      className={styles.modalBackdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className={styles.modalContent} role="dialog" aria-modal="true">
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <h2 className={styles.modalTitle}>
              <Upload size={19} color="#0d6efd" />
              <span>Bulk Upload Users</span>
            </h2>
            <p className={styles.modalSubtitle}>
              Import users from a filled-in copy of the template spreadsheet.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.modalBody}>
          {/* Expected columns, so a mismatch is self-diagnosing */}
          <div className={styles.columnsCard}>
            <span className={styles.columnsLabel}>Required columns</span>
            <div className={styles.columnsList}>
              {USER_TEMPLATE_HEADERS.map((header) => (
                <span key={header} className={styles.columnChip}>
                  {header}
                </span>
              ))}
            </div>
            <span className={styles.columnsHint}>
              Every row needs a password of at least 6 characters, a skill level from 1 to 20, and
              Y or N for admin. Up to {MAX_BULK_ROWS} rows per upload.
            </span>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".xlsx"
            className={styles.hiddenInput}
            onChange={handleSelect}
            disabled={isBusy}
          />

          <button
            type="button"
            className={styles.pickBtn}
            onClick={() => inputRef.current?.click()}
            disabled={isBusy}
          >
            <FileSpreadsheet size={16} />
            <span>{fileName ? "Choose a different file" : "Choose spreadsheet"}</span>
          </button>

          {fileName && (
            <div className={styles.fileRow}>
              <FileSpreadsheet size={14} className={styles.fileIcon} />
              <span className={styles.fileName}>{fileName}</span>
              {isParsing && <Loader2 size={14} className={styles.spinner} />}
              {!isParsing && rows.length > 0 && (
                <span className={styles.rowCount}>{rows.length} row(s) ready</span>
              )}
            </div>
          )}

          {parseError && (
            <div className={styles.errorAlert}>
              <AlertTriangle size={16} />
              <span>{parseError}</span>
            </div>
          )}

          {/* Per-row outcome: a typo on one line must not hide the rest */}
          {result && (
            <div className={styles.resultSection}>
              <div className={styles.resultSummary}>
                <span className={styles.resultCreated}>
                  <CheckCircle2 size={14} />
                  {result.created.length} created
                </span>
                <span className={styles.resultSkipped}>
                  <AlertTriangle size={14} />
                  {result.skipped.length} skipped
                </span>
              </div>

              {result.skipped.length > 0 && (
                <table className={styles.resultTable}>
                  <thead>
                    <tr>
                      <th className={styles.resultTh}>Row</th>
                      <th className={styles.resultTh}>Email</th>
                      <th className={styles.resultTh}>Why it was skipped</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.skipped.map((skip) => (
                      <tr key={`${skip.row}-${skip.email}`}>
                        <td className={styles.resultTd}>{skip.row}</td>
                        <td className={styles.resultTd}>{skip.email}</td>
                        <td className={styles.resultTd}>{skip.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={styles.btnCancel} onClick={onClose} disabled={isBusy}>
            <span>{result ? "Done" : "Cancel"}</span>
          </button>

          <button
            type="button"
            className={styles.btnSubmit}
            onClick={handleUpload}
            disabled={rows.length === 0 || isBusy || !!result}
            title={
              rows.length === 0
                ? "Choose a valid spreadsheet first"
                : `Import ${rows.length} row(s)`
            }
          >
            <span>
              {isUploading
                ? "Importing..."
                : rows.length > 0
                ? `Import ${rows.length} user(s)`
                : "Import"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
