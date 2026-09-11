"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import styles from "./EditProjectModal.module.css";

export interface EditProjectFormData {
  name: string;
  end_date: string;
}

interface EditProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData: {
    name: string;
    start_date: string;
    end_date: string;
  };
  onSubmit: (data: EditProjectFormData) => Promise<void> | void;
}

export default function EditProjectModal({
  isOpen,
  onClose,
  initialData,
  onSubmit,
}: EditProjectModalProps) {
  const [name, setName] = useState(initialData?.name || "");
  const [startDate, setStartDate] = useState(initialData?.start_date || "");
  const [endDate, setEndDate] = useState(initialData?.end_date || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync state whenever modal opens or initialData changes
  useEffect(() => {
    if (isOpen && initialData) {
      setName(initialData.name);
      setStartDate(initialData.start_date);
      setEndDate(initialData.end_date);
      setIsSubmitting(false);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter a Project Name.");
      return;
    }

    if (!endDate) {
      toast.error("Please select an End Date.");
      return;
    }

    if (startDate && endDate < startDate) {
      toast.error("End Date must be on or after Start Date.");
      return;
    }

    const updatedData: EditProjectFormData = {
      name: name.trim(),
      end_date: endDate,
    };

    try {
      setIsSubmitting(true);
      await onSubmit(updatedData);
      toast.success("Project details updated successfully!");
      onClose();
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        "Failed to update project.";
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={styles.modalBackdrop}
      onClick={(e) => {
        if (!isSubmitting && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={styles.modalContent}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <h2 className={styles.modalTitle}>Edit Project Details</h2>
            <p className={styles.modalSubtitle}>
              Update the project name and timeline duration.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          {/* Project Name */}
          <div className={styles.formGroup}>
            <label htmlFor="projectName" className={styles.label}>
              Project Name <span className={styles.required}>*</span>
            </label>
            <input
              id="projectName"
              type="text"
              className={styles.input}
              placeholder="e.g. CyberSentinel AI Threat Detection"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {/* Timeline Row (Start Date & End Date) */}
          <div className={styles.datesRow}>
            {/* Start Date (Disabled Date Selector) */}
            <div className={styles.formGroup}>
              <label htmlFor="projectStartDate" className={styles.label}>
                <span>Start Date</span>
              </label>
              <input
                id="projectStartDate"
                type="date"
                className={`${styles.input} ${styles.inputDisabled}`}
                value={startDate}
                disabled
              />
            </div>

            {/* End Date (Editable Date Selector) */}
            <div className={styles.formGroup}>
              <label htmlFor="projectEndDate" className={styles.label}>
                <span>End Date</span>
                <span className={styles.required}>*</span>
              </label>
              <input
                id="projectEndDate"
                type="date"
                className={styles.input}
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting}
              style={isSubmitting ? { opacity: 0.7, cursor: "not-allowed" } : undefined}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
