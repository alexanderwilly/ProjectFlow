"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { parseIntegerField, type NumericFieldValue, CODE_MAX_LENGTH, NAME_MAX_LENGTH } from "@/lib/forms";
import styles from "./NewDeliverableModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface NewDeliverableFormData {
  deliverable_code: string;
  name: string;
  workload_weight: number;
}

interface NewDeliverableModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobCode: string;
  jobTitle: string;
  defaultDeliverableCode: string;
  projectId?: string;
  jobId?: string;
  onSuccess?: () => void | Promise<void>;
  onSubmit?: (data: NewDeliverableFormData) => void;
}

export default function NewDeliverableModal({
  isOpen,
  onClose,
  jobCode,
  jobTitle,
  defaultDeliverableCode,
  projectId,
  jobId,
  onSuccess,
  onSubmit,
}: NewDeliverableModalProps) {
  const [deliverableCode, setDeliverableCode] = useState(defaultDeliverableCode);
  const [name, setName] = useState("");
  const [workloadWeight, setWorkloadWeight] = useState<NumericFieldValue>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setDeliverableCode(defaultDeliverableCode);
      setName("");
      setWorkloadWeight("");
      setIsSubmitting(false);
    }
  }, [isOpen, defaultDeliverableCode]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen) return null;

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!deliverableCode.trim()) {
      toast.error("Please enter a Deliverable Code.");
      return;
    }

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

    const payload: NewDeliverableFormData = {
      deliverable_code: deliverableCode.trim(),
      name: name.trim(),
      workload_weight: weightNum,
    };

    if (projectId && jobId) {
      setIsSubmitting(true);
      try {
        await api.post(`/projects/${projectId}/jobs/${jobId}/deliverables`, payload);
        toast.success(`Deliverable "${deliverableCode.trim()}" created successfully!`);
        if (onSuccess) await onSuccess();
        onClose();
      } catch (err: any) {
        console.error("Failed to create deliverable:", err);
        toast.error(err.response?.data?.message || "Failed to create deliverable.");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      toast.success(`Deliverable "${deliverableCode.trim()}" created successfully!`);
      if (onSubmit) onSubmit(payload);
      onClose();
    }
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
            <h2 className={styles.modalTitle}>Create New Deliverable</h2>
            <p className={styles.modalSubtitle}>
              Add a new deliverable to <strong>{jobCode}: {jobTitle}</strong>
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
          {/* Deliverable Code */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Deliverable Code <span className={styles.requiredStar}>*</span>
            </label>
            <input
              type="text"
              className={`${styles.input} ${styles.inputCode}`}
              value={deliverableCode}
              onChange={(e) => setDeliverableCode(e.target.value)}
              placeholder="e.g. OUT1"
              maxLength={CODE_MAX_LENGTH}
              required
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
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.btnSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className={styles.btnSpinner} />
                  <span>Creating...</span>
                </>
              ) : (
                "Create Deliverable"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
