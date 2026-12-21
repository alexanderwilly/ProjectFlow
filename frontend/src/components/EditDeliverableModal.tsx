"use client";

import React, { useState, useEffect } from "react";
import { X, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import { parseIntegerField, type NumericFieldValue, NAME_MAX_LENGTH } from "@/lib/forms";
import styles from "./EditDeliverableModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface EditDeliverableFormData {
  id: string;
  deliverable_code: string;
  name: string;
  workload_weight: number;
}

interface EditDeliverableModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobCode: string;
  jobTitle: string;
  initialData: {
    id: string;
    deliverable_code: string;
    name: string;
    workload_weight?: number;
  };
  projectId?: string;
  jobId?: string;
  onSuccess?: () => void | Promise<void>;
  onSubmit?: (data: EditDeliverableFormData) => void;
}

export default function EditDeliverableModal({
  isOpen,
  onClose,
  jobCode,
  jobTitle,
  initialData,
  projectId,
  jobId,
  onSuccess,
  onSubmit,
}: EditDeliverableModalProps) {
  const [deliverableCode, setDeliverableCode] = useState(
    initialData?.deliverable_code || ""
  );
  const [name, setName] = useState(initialData?.name || "");
  const [workloadWeight, setWorkloadWeight] = useState<NumericFieldValue>(
    initialData?.workload_weight ?? ""
  );
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);

  // Sync state when modal opens or initialData changes
  useEffect(() => {
    if (isOpen && initialData) {
      setDeliverableCode(initialData.deliverable_code);
      setName(initialData.name);
      setWorkloadWeight(initialData.workload_weight ?? "");
      setReason("");
      setIsSubmitting(false);
      setIsDeleting(false);
      setIsConfirmDeleteOpen(false);
    }
  }, [isOpen, initialData]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen) return null;

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter a Deliverable Name.");
      return;
    }

    const weightNum = parseIntegerField(workloadWeight);
    if (weightNum === null) {
      toast.error("Please enter a Workload Weight.");
      return;
    }
    if (!Number.isInteger(weightNum) || weightNum <= 0 || weightNum > 100) {
      toast.error("Workload weight must be a whole-number percentage between 1 and 100.");
      return;
    }

    if (!reason.trim()) {
      toast.error("Please provide a reason for this change.");
      return;
    }

    const payload = {
      name: name.trim(),
      workload_weight: weightNum,
      reason: reason.trim(),
    };

    if (projectId && jobId) {
      setIsSubmitting(true);
      try {
        await api.patch(
          `/projects/${projectId}/jobs/${jobId}/deliverables/${initialData.id}`,
          payload
        );
        toast.success(`Deliverable "${deliverableCode}" updated successfully!`);
        if (onSuccess) await onSuccess();
        onClose();
      } catch (err: any) {
        console.error("Failed to update deliverable:", err);
        toast.error(err.response?.data?.message || "Failed to update deliverable.");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      const updatedDeliverable: EditDeliverableFormData = {
        id: initialData.id,
        deliverable_code: deliverableCode,
        name: name.trim(),
        workload_weight: weightNum,
      };
      toast.success(`Deliverable "${deliverableCode}" updated successfully!`);
      if (onSubmit) onSubmit(updatedDeliverable);
      onClose();
    }
  };

  // Handle deliverable deletion confirmed via ConfirmDeleteModal
  const handleConfirmDelete = async () => {
    if (projectId && jobId) {
      setIsDeleting(true);
      try {
        await api.delete(
          `/projects/${projectId}/jobs/${jobId}/deliverables/${initialData.id}`
        );
        toast.success(`Deliverable "${deliverableCode}" deleted successfully!`);
        setIsConfirmDeleteOpen(false);
        if (onSuccess) await onSuccess();
        onClose();
      } catch (err: any) {
        console.error("Failed to delete deliverable:", err);
        toast.error(err.response?.data?.message || "Failed to delete deliverable.");
      } finally {
        setIsDeleting(false);
      }
    } else {
      toast.info("Delete action simulated.");
      setIsConfirmDeleteOpen(false);
      onClose();
    }
  };

  return (
    <div
      className={styles.modalBackdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting && !isDeleting) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className={styles.modalContent}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <h2 className={styles.modalTitle}>Edit Deliverable</h2>
            <p className={styles.modalSubtitle}>
              Update deliverable details for <strong>{jobCode}: {jobTitle}</strong>
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close modal"
            disabled={isSubmitting || isDeleting}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          {/* Deliverable Code (Uneditable) */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Deliverable Code <span className={styles.requiredStar}>*</span>
            </label>
            <input
              type="text"
              className={`${styles.input} ${styles.inputCode} ${styles.inputDisabled}`}
              value={deliverableCode}
              disabled
              readOnly
              title="Deliverable Code cannot be modified"
            />
          </div>

          {/* Deliverable Name */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Deliverable Name <span className={styles.requiredStar}>*</span>
            </label>
            <input
              type="text"
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. State Machine & Scene Transition Manager"
              maxLength={NAME_MAX_LENGTH}
              required
              autoFocus
              disabled={isSubmitting || isDeleting}
            />
          </div>

          {/* Target Estimated Workload Weight */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Target Estimated Workload Weight (%) <span className={styles.requiredStar}>*</span>
            </label>
            <div className={styles.inputWithSuffix}>
              <input
                type="number"
                min="1"
                max="100"
                step="1"
                className={styles.input}
                value={workloadWeight}
                onChange={(e) => setWorkloadWeight(e.target.value)}
                placeholder="e.g. 20"
                required
                disabled={isSubmitting || isDeleting}
              />
              <span className={styles.suffix}>%</span>
            </div>
          </div>

          {/* Reason for Change */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Reason for Change <span className={styles.requiredStar}>*</span>
            </label>
            <textarea
              className={styles.textarea}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Scope reduced after client review, workload reweighted accordingly"
              required
              disabled={isSubmitting || isDeleting}
            />
          </div>

          {/* Footer Actions */}
          <div className={styles.modalFooter}>
            {projectId && jobId && (
              <button
                type="button"
                className={styles.btnDelete}
                onClick={() => setIsConfirmDeleteOpen(true)}
                disabled={isSubmitting || isDeleting}
                title="Delete Deliverable"
              >
                <Trash2 size={15} />
                <span>Delete Deliverable</span>
              </button>
            )}

            <button
              type="button"
              className={styles.btnCancel}
              onClick={onClose}
              disabled={isSubmitting || isDeleting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.btnSubmit}
              disabled={isSubmitting || isDeleting}
            >
              {isSubmitting ? (
                <>
                  <span className={styles.btnSpinner} />
                  <span>Saving...</span>
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Confirmation Modal to Cancel or Delete */}
      <ConfirmDeleteModal
        isOpen={isConfirmDeleteOpen}
        onClose={() => {
          if (!isDeleting) setIsConfirmDeleteOpen(false);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Deliverable"
        itemType="deliverable"
        itemCode={deliverableCode}
        itemName={name}
        warningMessage="All tasks associated with this deliverable will also be permanently deleted. This action cannot be undone."
        confirmBtnText="Delete Deliverable"
        isDeleting={isDeleting}
      />
    </div>
  );
}
