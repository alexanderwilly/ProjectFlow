"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  X,
  ChevronLeft,
  Calendar,
  Layers,
  FileCheck,
  CheckCircle2,
  XCircle,
  Percent,
  MessageSquareQuote,
  Send,
} from "lucide-react";
import { toast } from "react-toastify";
import { EnrichedValidation } from "@/lib/data/validations";
import styles from "./ValidateTaskModal.module.css";

interface ValidateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  validation: EnrichedValidation | null;
  onSubmit?: (data: {
    validationId: string;
    decision: "approved" | "rejected";
    revisedProgress: number;
    reason: string;
  }) => void | Promise<void>;
}

export default function ValidateTaskModal({
  isOpen,
  onClose,
  validation,
  onSubmit,
}: ValidateTaskModalProps) {
  // Form State
  const [decision, setDecision] = useState<"approved" | "rejected">("approved");
  const [progress, setProgress] = useState<number>(100);
  const [note, setNote] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initialize/reset form state when validation changes or modal opens
  useEffect(() => {
    if (validation) {
      setDecision("approved");
      setProgress(validation.task_current_progress ?? 100);
      setNote("");
      setErrorMsg(null);
      setIsSubmitting(false);
    }
  }, [validation, isOpen]);

  // Handle decision change
  const handleDecisionChange = (newDecision: "approved" | "rejected") => {
    setDecision(newDecision);
    if (newDecision === "approved") {
      setProgress(100);
    } else {
      // Default to that task progress
      setProgress(validation?.task_current_progress ?? 100);
    }
  };

  // Close on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !validation) return null;

  // Format date helper
  const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  // Handle Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validation checks
    if (decision === "rejected" && !note.trim()) {
      const msg = "Please provide a validator note explaining the reason for rejection.";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (progress < 0 || progress > 100) {
      const msg = "Progress percentage must be between 0% and 100%.";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);

    const successMessage =
      decision === "approved"
        ? `Task "${validation.task_name}" has been approved successfully!`
        : `Task "${validation.task_name}" rejection submitted with revised progress (${progress}%).`;

    if (onSubmit) {
      try {
        await onSubmit({
          validationId: validation.id,
          decision,
          revisedProgress: decision === "approved" ? 100 : progress,
          reason: note.trim(),
        });
        toast.success(successMessage);
        onClose();
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || "Failed to submit validation decision.";
        setErrorMsg(msg);
        toast.error(msg);
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Simulating action feedback
      setTimeout(() => {
        setIsSubmitting(false);
        toast.success(successMessage);
        onClose();
      }, 300);
    }
  };

  const hierarchyCode = `${validation.job_code}/${validation.deliverable_code}/${validation.task_code}`;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.modalContainer}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="validate-modal-title"
      >
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.titleWrapper}>
            <div className={styles.iconContainer}>
              <ShieldCheck size={20} color="#0d6efd" />
            </div>
            <div>
              <h2 id="validate-modal-title" className={styles.modalTitle}>
                Validate Task Progress
              </h2>
              <p className={styles.modalSubtitle}>
                Review submitted completion claim and submit your validator decision
              </p>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.modalBody}>
            {/* Top Read-Only Task Summary Card */}
            <div className={styles.summaryCard}>
              {/* Code Hierarchy */}
              <div className={styles.detailsRow}>
                <span className={styles.detailsLabel}>Code Hierarchy:</span>
                <span className={styles.detailsValue}>
                  <span className={styles.codeHierarchyBadge}>{hierarchyCode}</span>
                </span>
              </div>

              {/* Hierarchy Pills Breakdown */}
              <div className={styles.codeBreakdownRow}>
                <span className={styles.codeBreakdownItem}>
                  <span className={styles.codeBreakdownLabel}>Job:</span>
                  <span className={styles.codeSubBadge}>{validation.job_code}</span>
                </span>
                <span className={styles.codeBreakdownItem}>
                  <span className={styles.codeBreakdownLabel}>Deliverable:</span>
                  <span className={styles.codeSubBadge}>{validation.deliverable_code}</span>
                </span>
                <span className={styles.codeBreakdownItem}>
                  <span className={styles.codeBreakdownLabel}>Task:</span>
                  <span className={styles.codeSubBadge}>{validation.task_code}</span>
                </span>
              </div>

              <div className={styles.divider} />

              {/* Task Name */}
              <div className={styles.detailsRow}>
                <span className={styles.detailsLabel}>Task Name:</span>
                <span className={styles.detailsValueBold}>{validation.task_name}</span>
              </div>

              {/* Deliverable Context */}
              {validation.deliverable_name && (
                <div className={styles.detailsRow}>
                  <span className={styles.detailsLabel}>Deliverable:</span>
                  <span className={styles.detailsValue}>{validation.deliverable_name}</span>
                </div>
              )}

              <div className={styles.divider} />

              {/* Assignee (Who submitted the claim) */}
              <div className={styles.detailsRow}>
                <span className={styles.detailsLabel}>Assignee:</span>
                <span className={styles.detailsValue}>
                  <div className={styles.assigneeWrapper}>
                    <div className={styles.assigneeAvatar}>
                      {validation.assignee_name
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <span className={styles.assigneeName}>{validation.assignee_name}</span>
                  </div>
                </span>
              </div>

              {/* Claimed Progress */}
              <div className={styles.detailsRow}>
                <span className={styles.detailsLabel}>Claimed Progress:</span>
                <span className={styles.detailsValue}>
                  <span className={styles.claimedProgressBadge}>
                    <Percent size={12} />
                    <span>100% (Completed)</span>
                  </span>
                </span>
              </div>

              {/* Submitted At */}
              <div className={styles.detailsRow}>
                <span className={styles.detailsLabel}>Submitted At:</span>
                <span className={styles.detailsValue}>
                  <div className={styles.dateWrapper}>
                    <Calendar size={14} color="#64748b" />
                    <span>{formatDateTime(validation.submitted_at)}</span>
                  </div>
                </span>
              </div>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className={styles.errorAlert}>
                <XCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Interactive Section: Validation Decision */}
            <div className={styles.inputSection}>
              <div className={styles.sectionHeader}>
                <FileCheck size={16} color="#0f172a" />
                <span className={styles.sectionTitle}>Validator Decision</span>
              </div>

              {/* Decision Radio Selector Cards */}
              <div className={styles.decisionGrid}>
                {/* Approve Card */}
                <button
                  type="button"
                  className={`${styles.decisionCard} ${decision === "approved" ? styles.decisionCardApprovedActive : ""
                    }`}
                  onClick={() => handleDecisionChange("approved")}
                >
                  <div className={styles.decisionCardHeader}>
                    <CheckCircle2
                      size={18}
                      className={
                        decision === "approved" ? styles.checkIconApproved : styles.checkIconInactive
                      }
                    />
                    <span className={styles.decisionCardTitle}>Approve Task</span>
                  </div>
                  <p className={styles.decisionCardDesc}>
                    Verify task as 100% complete and approve final deliverable.
                  </p>
                </button>

                {/* Reject Card */}
                <button
                  type="button"
                  className={`${styles.decisionCard} ${decision === "rejected" ? styles.decisionCardRejectedActive : ""
                    }`}
                  onClick={() => handleDecisionChange("rejected")}
                >
                  <div className={styles.decisionCardHeader}>
                    <XCircle
                      size={18}
                      className={
                        decision === "rejected" ? styles.checkIconRejected : styles.checkIconInactive
                      }
                    />
                    <span className={styles.decisionCardTitle}>Reject & Request Revision</span>
                  </div>
                  <p className={styles.decisionCardDesc}>
                    Reject claim, adjust progress percentage, and provide feedback.
                  </p>
                </button>
              </div>

              {/* Progress Percentage Input */}
              <div className={styles.fieldGroup}>
                <label htmlFor="progress-percentage-input" className={styles.fieldLabel}>
                  <span>Progress Percentage</span>
                </label>
                <div className={styles.numberInputWrapper}>
                  <input
                    id="progress-percentage-input"
                    type="number"
                    min="0"
                    max="100"
                    value={progress}
                    disabled={decision === "approved"}
                    onChange={(e) => setProgress(Number(e.target.value))}
                    className={`${styles.numberInput} ${decision === "approved" ? styles.numberInputDisabled : ""
                      }`}
                  />
                  <span className={styles.unitAddon}>%</span>
                </div>
              </div>

              {/* Validator Note Textarea */}
              <div className={styles.fieldGroup}>
                <div className={styles.labelWithIcon}>
                  <MessageSquareQuote size={14} color="#64748b" />
                  <label htmlFor="validator-note-input" className={styles.fieldLabel}>
                    <span>Validator Note</span>
                    {decision === "rejected" ? (
                      <span className={styles.requiredIndicator}> (Required)*</span>
                    ) : (
                      <span className={styles.optionalIndicator}> (Optional)</span>
                    )}
                  </label>
                </div>
                <textarea
                  id="validator-note-input"
                  rows={3}
                  className={styles.textareaInput}
                  placeholder={
                    decision === "approved"
                      ? "Enter optional feedback or commendation notes..."
                      : "Explain the reason for rejection and specify rework guidance..."
                  }
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className={styles.modalFooter}>
            {/* Back Button on Bottom Left */}
            <button
              type="button"
              className={styles.btnBack}
              onClick={onClose}
              title="Back to Validations list"
              disabled={isSubmitting}
            >
              <ChevronLeft size={16} />
              <span>Back</span>
            </button>

            {/* Submit Button on Bottom Right */}
            <button
              type="submit"
              className={styles.btnSubmit}
              disabled={isSubmitting}
            >
              <span>{isSubmitting ? "Submitting..." : "Submit"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
