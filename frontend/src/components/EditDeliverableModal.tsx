"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import styles from "./EditDeliverableModal.module.css";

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
  onSubmit: (data: EditDeliverableFormData) => void;
}

export default function EditDeliverableModal({
  isOpen,
  onClose,
  jobCode,
  jobTitle,
  initialData,
  onSubmit,
}: EditDeliverableModalProps) {
  const [deliverableCode, setDeliverableCode] = useState(
    initialData?.deliverable_code || ""
  );
  const [name, setName] = useState(initialData?.name || "");
  const [workloadWeight, setWorkloadWeight] = useState<number | string>(
    initialData?.workload_weight ?? 0
  );

  // Sync state when modal opens or initialData changes
  useEffect(() => {
    if (isOpen && initialData) {
      setDeliverableCode(initialData.deliverable_code);
      setName(initialData.name);
      setWorkloadWeight(initialData.workload_weight ?? 0);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter a Deliverable Name.");
      return;
    }

    const weightNum = Number(workloadWeight);
    if (isNaN(weightNum) || weightNum <= 0 || weightNum > 100) {
      toast.error("Please enter a valid workload weight percentage between 1 and 100.");
      return;
    }

    const updatedDeliverable: EditDeliverableFormData = {
      id: initialData.id,
      deliverable_code: deliverableCode,
      name: name.trim(),
      workload_weight: weightNum,
    };

    // Trigger confirmation toast
    toast.success(`Deliverable "${deliverableCode}" updated successfully!`);

    // Submit and close modal
    onSubmit(updatedDeliverable);
    onClose();
  };

  return (
    <div
      className={styles.modalBackdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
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
              required
              autoFocus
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
              />
              <span className={styles.suffix}>%</span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.btnCancel}
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className={styles.btnSubmit}>
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
