"use client";

import React, { useState, useEffect } from "react";
import { X, Clock, Link2, Send } from "lucide-react";
import { toast } from "react-toastify";
import AttachmentPicker from "@/components/AttachmentPicker";
import { parseNumericField, type NumericFieldValue } from "@/lib/forms";
import styles from "./SubmitClaimModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface SubmitClaimPayload {
  taskId: string;
  durationMinutes: number;
  description?: string;
  proofLink?: string;
  files: File[];
}

export interface SubmitClaimTask {
  id: string;
  task_code: string;
  name: string;
  progress: number;
  status?: string;
}

interface SubmitClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: SubmitClaimTask | null;
  currentProgress: number;
  deliverableName?: string;
  onSubmit: (payload: SubmitClaimPayload) => void | Promise<void>;
}

export default function SubmitClaimModal({
  isOpen,
  onClose,
  task,
  currentProgress,
  deliverableName,
  onSubmit,
}: SubmitClaimModalProps) {
  const [durationMinutes, setDurationMinutes] = useState<NumericFieldValue>("");
  const [description, setDescription] = useState("");
  const [proofLink, setProofLink] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDurationMinutes("");
      setDescription("");
      setProofLink("");
      setFiles([]);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen || !task) return null;

  // Calculate word count
  const countWords = (text: string): number => {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  };

  const wordCount = countWords(description);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) return;

    const duration = parseNumericField(durationMinutes);
    if (duration === null) {
      toast.error("Please enter the Work Duration in minutes.");
      return;
    }
    if (duration <= 0) {
      toast.error("Work duration must be greater than 0 minutes.");
      return;
    }

    if (wordCount > 250) {
      toast.error(`Description cannot exceed 250 words (currently ${wordCount} words).`);
      return;
    }

    if (currentProgress === 0) {
      toast.error("Cannot submit claim with 0% progress.");
      return;
    }

    // Checked here so a typo is caught before any file is uploaded; the API
    // validates it again.
    const trimmedLink = proofLink.trim();
    if (trimmedLink && !/^https?:\/\//i.test(trimmedLink)) {
      toast.error("Proof link must start with http:// or https://");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        taskId: task.id,
        durationMinutes: duration,
        description: description.trim(),
        proofLink: trimmedLink || undefined,
        files,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div
        className={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <h2 className={styles.modalTitle}>
              <Send size={20} color="#0d6efd" />
              <span>Submit Task Claim</span>
            </h2>
            <p className={styles.modalSubtitle}>
              Submit work progress and duration claim for validator verification
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            title="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          {/* Read-Only Details Card */}
          <div className={styles.readOnlyCard}>
            <div className={styles.readOnlyRow}>
              <span className={styles.readOnlyLabel}>Task Code:</span>
              <span className={styles.readOnlyValue}>
                <span className={styles.codeBadge}>{task.task_code}</span>
              </span>
            </div>

            <div className={styles.readOnlyRow}>
              <span className={styles.readOnlyLabel}>Task Name:</span>
              <span className={styles.readOnlyValue}>{task.name}</span>
            </div>

            {deliverableName && (
              <div className={styles.readOnlyRow}>
                <span className={styles.readOnlyLabel}>Deliverable:</span>
                <span className={styles.readOnlyValue}>{deliverableName}</span>
              </div>
            )}

            <div className={styles.divider} />

            <div className={styles.readOnlyRow}>
              <span className={styles.readOnlyLabel}>Previous Claimed Progress:</span>
              <span className={styles.readOnlyValue}>
                <span className={styles.progressBadge}>{task.progress}%</span>
              </span>
            </div>

            <div className={styles.readOnlyRow}>
              <span className={styles.readOnlyLabel}>New Claimed Progress:</span>
              <span className={styles.readOnlyValue}>
                <span className={styles.currentProgressBadge}>{currentProgress}%</span>
              </span>
            </div>
          </div>

          {/* Editable Work Description */}
          <div className={styles.formGroup}>
            <div className={styles.fieldHeaderRow}>
              <label htmlFor="workDescription" className={styles.label}>
                Work Description{" "}
                <span className={styles.helperText}>(Optional, max 250 words)</span>
              </label>
              <span
                className={`${styles.wordCounter} ${wordCount > 250 ? styles.wordCounterExceeded : ""
                  }`}
              >
                {wordCount} / 250 words
              </span>
            </div>
            <textarea
              id="workDescription"
              className={styles.textarea}
              placeholder="Describe the summary of activities or work delivered for this task..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              autoFocus
            />
            <span className={styles.helperText}>
              Provide a brief summary of the work performed for the validator&apos;s review.
            </span>
          </div>

          {/* Optional evidence for the validator / audit trail */}
          <div className={styles.formGroup}>
            <label htmlFor="proofLink" className={styles.label}>
              Proof Link <span className={styles.helperText}>(Optional)</span>
            </label>
            <div className={styles.inputWrapper}>
              <Link2 size={16} className={styles.inputIcon} />
              <input
                id="proofLink"
                type="url"
                className={styles.input}
                placeholder="https://..."
                value={proofLink}
                onChange={(e) => setProofLink(e.target.value)}
              />
            </div>
            <span className={styles.helperText}>
              Link to a commit, document or dashboard that backs up this claim.
            </span>
          </div>

          <div className={styles.formGroup}>
            <AttachmentPicker
              label="Supporting Documents (Optional)"
              files={files}
              onChange={setFiles}
              disabled={isSubmitting}
            />
          </div>

          {/* Editable Work Duration */}
          <div className={styles.formGroup}>
            <label htmlFor="durationMinutes" className={styles.label}>
              Work Duration (Minutes) <span className={styles.requiredStar}>*</span>
            </label>
            <div className={styles.inputWrapper}>
              <Clock size={16} className={styles.inputIcon} />
              <input
                id="durationMinutes"
                type="number"
                min="1"
                step="1"
                className={styles.input}
                placeholder="e.g. 120"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
            </div>
            <span className={styles.helperText}>
              Specify the total minutes dedicated to this task for this claim submission.
            </span>
          </div>

          {/* Cancel and Submit Button */}
          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.btnCancel}
              onClick={onClose}
              disabled={isSubmitting}
            >
              <span>Cancel</span>
            </button>

            <button
              type="submit"
              className={styles.btnSubmit}
              disabled={currentProgress === 0 || isSubmitting}
              title={currentProgress === 0 ? "Cannot submit claim with 0% progress" : "Submit Claim"}
            >
              <span>
                {isSubmitting
                  ? files.length > 0
                    ? "Uploading attachments..."
                    : "Submitting..."
                  : "Submit Claim"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
