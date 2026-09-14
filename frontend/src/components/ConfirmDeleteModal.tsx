"use client";

import React, { useEffect } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import styles from "./ConfirmDeleteModal.module.css";

export interface ConfirmDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  itemType?: string;
  itemCode?: string;
  itemName?: string;
  message?: string;
  warningMessage?: string;
  confirmBtnText?: string;
  isDeleting?: boolean;
}

export default function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Delete Job",
  itemType = "job",
  itemCode,
  itemName,
  message,
  warningMessage = "This action will permanently delete this item and all associated deliverables, tasks, and validation records. This cannot be undone.",
  confirmBtnText = "Delete Job",
  isDeleting = false,
}: ConfirmDeleteModalProps) {
  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isDeleting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isDeleting, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={styles.modalBackdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className={styles.modalContent}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.iconWrapper}>
            <Trash2 size={22} />
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close modal"
            disabled={isDeleting}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className={styles.modalBody}>
          <h2 className={styles.modalTitle}>{title}</h2>

          <p className={styles.modalMessage}>
            {message ? (
              message
            ) : (
              <>
                Are you sure you want to delete this {itemType}
                {itemCode ? (
                  <>
                    :{" "}
                    <span className={styles.itemHighlight}>
                      {itemCode}
                      {itemName ? ` - ${itemName}` : ""}
                    </span>
                  </>
                ) : null}
                ?
              </>
            )}
          </p>

          {warningMessage && (
            <div className={styles.warningBox}>
              <AlertTriangle size={16} className={styles.warningIcon} />
              <span>{warningMessage}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.btnCancel}
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className={styles.btnDelete}
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <span className={styles.btnSpinner} />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 size={15} />
                <span>{confirmBtnText}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
