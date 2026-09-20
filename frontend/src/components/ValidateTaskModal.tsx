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
  Link2,
  ClipboardList,
} from "lucide-react";
import { toast } from "react-toastify";
import { EnrichedValidation } from "@/lib/data/validations";
import AttachmentPicker from "@/components/AttachmentPicker";
import AttachmentList from "@/components/AttachmentList";
import { parseIntegerField, type NumericFieldValue } from "@/lib/forms";
import styles from "./ValidateTaskModal.module.css";

interface ValidateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  validation: EnrichedValidation | null;
  onSubmit?: (data: {
    validationId: string;
    decision: "approved" | "rejected";
    revisedProgress: number;
    reason: string;
    files: File[];
  }) => void | Promise<void>;
}

export default function ValidateTaskModal({
  isOpen,
  onClose,
  projectId,
  validation,
  onSubmit,
}: ValidateTaskModalProps) {
  // Form State
  const [decision, setDecision] = useState<"approved" | "rejected">("rejected");
  const [progress, setProgress] = useState<NumericFieldValue>(100);
  const [note, setNote] = useState<string>("");
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initialize/reset form state when validation changes or modal opens
  useEffect(() => {
    if (validation) {
      // Defaults to Reject so approving a task is always a deliberate click.
      setDecision("rejected");
      setProgress(validation.task_current_progress ?? 100);
      setNote("");
      setFiles([]);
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

    const parsedProgress = parseIntegerField(progress);
    if (parsedProgress === null) {
      const msg = "Please enter a progress percentage.";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (parsedProgress < 0 || parsedProgress > 100) {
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
          revisedProgress: decision === "approved" ? 100 : parsedProgress,
          reason: note.trim(),
          files: decision === "rejected" ? files : [],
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
  const claimHistory = validation.claimHistory || [];
  // The claim that opened this validation is the last one in the window.
  const claimedProgress =
    claimHistory.length > 0
      ? claimHistory[claimHistory.length - 1].claimed_progress
      : validation.task_current_progress ?? 100;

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

              {/* Claimed Progress — taken from the claim, not assumed */}
              <div className={styles.detailsRow}>
                <span className={styles.detailsLabel}>Claimed Progress:</span>
                <span className={styles.detailsValue}>
                  <span className={styles.claimedProgressBadge}>
                    <Percent size={12} />
                    <span>
                      {claimedProgress}%{claimedProgress >= 100 ? " (Completed)" : ""}
                    </span>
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

            {/* Claim trail for THIS attempt — everything the assignee logged
                since the previous rejection. Without it the reviewer is
                deciding on a single 100% claim with no context. */}
            <div className={styles.inputSection}>
              <div className={styles.sectionHeader}>
                <ClipboardList size={16} color="#0f172a" />
                <span className={styles.sectionTitle}>
                  Claim History{claimHistory.length > 0 ? ` (${claimHistory.length})` : ""}
                </span>
              </div>

              {claimHistory.length === 0 ? (
                <p className={styles.claimEmpty}>
                  No claims recorded for this attempt.
                </p>
              ) : (
                <div className={styles.claimList}>
                  {claimHistory.map((claim) => (
                    <div key={claim.id} className={styles.claimCard}>
                      <div className={styles.claimCardHeader}>
                        <span className={styles.claimNoBadge}>
                          Claim #{claim.claim_no ?? "-"}
                        </span>
                        <span className={styles.claimProgressBadge}>
                          {claim.claimed_progress}%
                        </span>
                        <span className={styles.claimDuration}>
                          {claim.claimed_duration} min
                        </span>
                        <span className={styles.claimDate}>
                          {formatDateTime(claim.created_at)}
                        </span>
                      </div>

                      <p className={styles.claimNote}>
                        {claim.description || "No work description provided."}
                      </p>

                      {claim.proof_link && (
                        <a
                          className={styles.claimProofLink}
                          href={claim.proof_link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Link2 size={13} />
                          <span>{claim.proof_link}</span>
                        </a>
                      )}

                      <AttachmentList
                        projectId={projectId}
                        attachments={claim.attachments}
                        compact
                      />
                    </div>
                  ))}
                </div>
              )}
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
                    onChange={(e) => setProgress(e.target.value)}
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

              {/* Supporting evidence for a rejection — annotated screenshots,
                  a marked-up document, whatever justifies the decision. */}
              {decision === "rejected" && (
                <div className={styles.fieldGroup}>
                  <AttachmentPicker
                    label="Supporting Evidence (Optional)"
                    hint="Attach the images or documents that explain the rejection — up to 10 MB each."
                    files={files}
                    onChange={setFiles}
                    disabled={isSubmitting}
                  />
                </div>
              )}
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
              <span>
                {isSubmitting
                  ? decision === "rejected" && files.length > 0
                    ? "Uploading evidence..."
                    : "Submitting..."
                  : "Submit"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
