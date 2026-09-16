"use client";

import React, { useState, useEffect } from "react";
import { X, Clock, FileText, Send, CheckCircle2 } from "lucide-react";
import { toast } from "react-toastify";
import styles from "./SubmitClaimModal.module.css";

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
  onSubmit: (taskId: string, durationMinutes: number, description?: string) => void;
}

export default function SubmitClaimModal({
  isOpen,
  onClose,
  task,
  currentProgress,
  deliverableName,
  onSubmit,
}: SubmitClaimModalProps) {
  const [durationMinutes, setDurationMinutes] = useState<number | string>(60);
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (isOpen) {
      setDurationMinutes(60);
      setDescription("");
    }
  }, [isOpen]);

  if (!isOpen || !task) return null;

  // Calculate word count
  const countWords = (text: string): number => {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  };

  const wordCount = countWords(description);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const duration = Number(durationMinutes);
    if (isNaN(duration) || duration <= 0) {
      toast.error("Please enter a valid work duration greater than 0 minutes.");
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

    onSubmit(task.id, duration, description.trim());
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
                autoFocus
              />
            </div>
            <span className={styles.helperText}>
              Specify the total minutes dedicated to this task for this claim submission.
            </span>
          </div>

          {/* Editable Work Description */}
          <div className={styles.formGroup}>
            <div className={styles.fieldHeaderRow}>
              <label htmlFor="workDescription" className={styles.label}>
                Work Description <span className={styles.helperText}>(Max 250 words)</span>
              </label>
              <span
                className={`${styles.wordCounter} ${
                  wordCount > 250 ? styles.wordCounterExceeded : ""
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
            />
            <span className={styles.helperText}>
              Provide a brief summary of the work performed for the validator's review.
            </span>
          </div>

          {/* Cancel and Submit Button */}
          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.btnCancel}
              onClick={onClose}
            >
              <span>Cancel</span>
            </button>

            <button
              type="submit"
              className={styles.btnSubmit}
              disabled={currentProgress === 0}
              title={currentProgress === 0 ? "Cannot submit claim with 0% progress" : "Submit Claim"}
            >
              <span>Submit Claim</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
