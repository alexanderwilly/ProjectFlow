"use client";

import React, { useEffect } from "react";
import {
  X,
  Calendar,
  ChevronLeft,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  MessageSquareQuote,
  ClipboardList,
  Paperclip,
  Link2,
} from "lucide-react";
import { EnrichedValidation } from "@/lib/data/validations";
import AttachmentList from "@/components/AttachmentList";
import styles from "./ValidationDetailsModal.module.css";

interface ValidationDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  validation: EnrichedValidation | null;
}

export default function ValidationDetailsModal({
  isOpen,
  onClose,
  projectId,
  validation,
}: ValidationDetailsModalProps) {
  // Close on Escape key press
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

  const claimHistory = validation.claimHistory || [];
  const hierarchyCode = `${validation.job_code}/${validation.deliverable_code}/${validation.task_code}`;
  const isPending = validation.status?.toLowerCase() === "pending";
  const isApproved = validation.status?.toLowerCase() === "approved";
  const isRejected = validation.status?.toLowerCase() === "rejected";

  // Render Status Badge
  const renderStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return (
          <span className={`${styles.statusBadge} ${styles.statusApproved}`}>
            <CheckCircle2 size={13} />
            <span>Approved</span>
          </span>
        );
      case "pending":
        return (
          <span className={`${styles.statusBadge} ${styles.statusPending}`}>
            <Clock size={13} />
            <span>Pending</span>
          </span>
        );
      case "rejected":
        return (
          <span className={`${styles.statusBadge} ${styles.statusRejected}`}>
            <XCircle size={13} />
            <span>Rejected</span>
          </span>
        );
      default:
        return (
          <span className={styles.statusBadge}>
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div
        className={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="validation-details-title"
      >
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <h2 id="validation-details-title" className={styles.modalTitle}>
              <ShieldCheck size={20} color="#0d6efd" />
              <span>Validation Details</span>
            </h2>
            <p className={styles.modalSubtitle}>
              Detailed review summary and validator assessment
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            title="Close modal"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {/* Read-Only Details Card */}
          <div className={styles.detailsCard}>
            {/* Code Hierarchy */}
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Code Hierarchy:</span>
              <span className={styles.detailsValue}>
                <span className={styles.hierarchyBadge} title="Job / Deliverable / Task Code">
                  {hierarchyCode}
                </span>
              </span>
            </div>

            {/* Breakdown per level */}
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
              <span className={styles.detailsValue}>{validation.task_name}</span>
            </div>

            {/* Deliverable Context */}
            {validation.deliverable_name && (
              <div className={styles.detailsRow}>
                <span className={styles.detailsLabel}>Deliverable:</span>
                <span className={styles.detailsValue}>{validation.deliverable_name}</span>
              </div>
            )}

            <div className={styles.divider} />

            {/* Status */}
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Status:</span>
              <span className={styles.detailsValue}>
                {renderStatusBadge(validation.status)}
              </span>
            </div>

            {/* Revised Progress (if rejected) */}
            {validation.status === "rejected" && validation.revised_progress !== null && validation.revised_progress !== undefined && (
              <div className={styles.detailsRow}>
                <span className={styles.detailsLabel}>Revised Progress:</span>
                <span className={styles.detailsValue}>
                  <span className={styles.revisedBadge}>{validation.revised_progress}%</span>
                </span>
              </div>
            )}

            {/* Validator (PIC) */}
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Validator (PIC):</span>
              <span className={styles.detailsValue}>
                <div className={styles.validatorWrapper}>
                  <div className={styles.validatorAvatar}>
                    {validation.validator_name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <span>{validation.validator_name}</span>
                </div>
              </span>
            </div>

            {/* Assignee */}
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Assignee:</span>
              <span className={styles.detailsValue}>
                <div className={styles.validatorWrapper}>
                  <div className={styles.validatorAvatar}>
                    {validation.assignee_name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <span>{validation.assignee_name}</span>
                </div>
              </span>
            </div>

            <div className={styles.divider} />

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

            {/* Validated At */}
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Validated At:</span>
              <span className={styles.detailsValue}>
                <div className={styles.dateWrapper}>
                  <Calendar size={14} color="#64748b" />
                  <span>{formatDateTime(validation.validated_at)}</span>
                </div>
              </span>
            </div>
          </div>

          {/* The assignee's side of the story: every claim logged during this
              attempt, with the evidence each one carried. */}
          <div className={styles.reasonSection}>
            <div className={styles.sectionHeader}>
              <ClipboardList size={15} color="#475569" />
              <span className={styles.sectionTitle}>
                Claim History{claimHistory.length > 0 ? ` (${claimHistory.length})` : ""}
              </span>
            </div>

            {claimHistory.length === 0 ? (
              <p className={styles.emptyText}>No claims recorded for this attempt.</p>
            ) : (
              <div className={styles.claimList}>
                {claimHistory.map((claim) => (
                  <div key={claim.id} className={styles.claimCard}>
                    <div className={styles.claimCardHeader}>
                      <span className={styles.claimNoBadge}>Claim #{claim.claim_no ?? "-"}</span>
                      <span className={styles.claimProgressBadge}>{claim.claimed_progress}%</span>
                      <span className={styles.claimDuration}>{claim.claimed_duration} min</span>
                      <span className={styles.claimDate}>{formatDateTime(claim.created_at)}</span>
                    </div>

                    <p className={styles.claimNote}>
                      {claim.description || "No work description provided."}
                    </p>

                    {claim.proof_link && (
                      <a
                        className={styles.proofLink}
                        href={claim.proof_link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Link2 size={13} />
                        <span>{claim.proof_link}</span>
                      </a>
                    )}

                    <AttachmentList projectId={projectId} attachments={claim.attachments} compact />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Validator Note (Shown only if NOT pending and reason exists) */}
          {!isPending && validation.reason && (
            <div className={styles.reasonSection}>
              <div className={styles.sectionHeader}>
                <MessageSquareQuote size={15} color="#475569" />
                <span className={styles.sectionTitle}>Validator Note</span>
              </div>
              <div className={styles.reasonBox}>
                <p className={styles.reasonText}>{validation.reason}</p>
              </div>
            </div>
          )}

          {/* Evidence the validator attached to their decision */}
          {!isPending && (validation.attachments?.length ?? 0) > 0 && (
            <div className={styles.reasonSection}>
              <div className={styles.sectionHeader}>
                <Paperclip size={15} color="#475569" />
                <span className={styles.sectionTitle}>Validator Evidence</span>
              </div>
              <AttachmentList projectId={projectId} attachments={validation.attachments} />
            </div>
          )}
        </div>

        {/* Modal Footer: Back button on the bottom left */}
        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.btnBack}
            onClick={onClose}
            title="Back to Validations list"
          >
            <ChevronLeft size={16} />
            <span>Back</span>
          </button>
        </div>
      </div>
    </div>
  );
}
