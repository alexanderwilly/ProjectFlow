"use client";

import React, { useEffect } from "react";
import { X, Clock, Calendar, ChevronLeft, FileCheck2, FileText, Link2, Paperclip } from "lucide-react";
import { EnrichedClaim } from "@/lib/data/claims";
import AttachmentList from "@/components/AttachmentList";
import styles from "./ClaimDetailsModal.module.css";

interface ClaimDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  claim: EnrichedClaim | null;
}

export default function ClaimDetailsModal({
  isOpen,
  onClose,
  projectId,
  claim,
}: ClaimDetailsModalProps) {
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

  if (!isOpen || !claim) return null;

  // Format date helper
  const formatDateTime = (dateStr?: string) => {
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

  const hierarchyCode = `${claim.job_code}/${claim.deliverable_code}/${claim.task_code}`;

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div
        className={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="claim-details-title"
      >
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <h2 id="claim-details-title" className={styles.modalTitle}>
              <FileCheck2 size={20} color="#0d6efd" />
              <span>Claim Details</span>
            </h2>
            <p className={styles.modalSubtitle}>
              Detailed information and submission summary for this task claim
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

            <div className={styles.codeBreakdownRow}>
              <span className={styles.codeBreakdownItem}>
                <span className={styles.codeBreakdownLabel}>Job:</span>
                <span className={styles.codeSubBadge}>{claim.job_code}</span>
              </span>
              <span className={styles.codeBreakdownItem}>
                <span className={styles.codeBreakdownLabel}>Deliverable:</span>
                <span className={styles.codeSubBadge}>{claim.deliverable_code}</span>
              </span>
              <span className={styles.codeBreakdownItem}>
                <span className={styles.codeBreakdownLabel}>Task:</span>
                <span className={styles.codeSubBadge}>{claim.task_code}</span>
              </span>
            </div>

            <div className={styles.divider} />

            {/* Task Name */}
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Task Name:</span>
              <span className={styles.detailsValue}>{claim.task_name}</span>
            </div>

            {/* Deliverable Context */}
            {claim.deliverable_name && (
              <div className={styles.detailsRow}>
                <span className={styles.detailsLabel}>Deliverable:</span>
                <span className={styles.detailsValue}>{claim.deliverable_name}</span>
              </div>
            )}

            <div className={styles.divider} />

            {/* Assignee */}
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Assignee:</span>
              <span className={styles.detailsValue}>
                <div className={styles.assigneeWrapper}>
                  <div className={styles.assigneeAvatar}>
                    {claim.assignee_name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <span className={styles.assigneeName}>{claim.assignee_name}</span>
                </div>
              </span>
            </div>

            <div className={styles.divider} />

            {/* Claimed Progress */}
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Claimed Progress:</span>
              <span className={styles.detailsValue}>
                <span className={styles.progressBadge}>{claim.claimed_progress}%</span>
              </span>
            </div>

            {/* Claimed Duration */}
            <div className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Claimed Duration:</span>
              <span className={styles.detailsValue}>
                <div className={styles.durationWrapper}>
                  <Clock size={14} color="#0284c7" />
                  <span>{claim.claimed_duration} mins</span>
                  <span className={styles.durationHours}>
                    ({(claim.claimed_duration / 60).toFixed(1)} hrs)
                  </span>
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
                  <span>{formatDateTime(claim.created_at)}</span>
                </div>
              </span>
            </div>
          </div>

          {/* Work Description Section */}
          <div className={styles.descriptionSection}>
            <div className={styles.sectionHeader}>
              <FileText size={15} color="#475569" />
              <span className={styles.sectionTitle}>Work Description</span>
            </div>
            <div className={styles.descriptionBox}>
              <p className={styles.descriptionText}>
                {claim.description ? claim.description : "No description provided for this claim."}
              </p>
            </div>
          </div>

          {/* Evidence submitted with the claim */}
          <div className={styles.descriptionSection}>
            <div className={styles.sectionHeader}>
              <Paperclip size={15} color="#475569" />
              <span className={styles.sectionTitle}>Supporting Evidence</span>
            </div>

            {claim.proof_link && (
              <a
                className={styles.proofLink}
                href={claim.proof_link}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Link2 size={14} />
                <span>{claim.proof_link}</span>
              </a>
            )}

            <AttachmentList
              projectId={projectId}
              attachments={claim.attachments}
              emptyText={
                claim.proof_link
                  ? undefined
                  : "No proof link or attachments were submitted with this claim."
              }
            />
          </div>
        </div>

        {/* Modal Footer: Back button on the bottom left */}
        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.btnBack}
            onClick={onClose}
            title="Back to Claims list"
          >
            <ChevronLeft size={16} />
            <span>Back</span>
          </button>
        </div>
      </div>
    </div>
  );
}
