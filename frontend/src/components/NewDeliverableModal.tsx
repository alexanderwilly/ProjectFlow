"use client";

import React, { useState, useEffect } from "react";
import { X, Plus } from "lucide-react";
import { toast } from "react-toastify";
import styles from "./NewDeliverableModal.module.css";

export interface NewDeliverableFormData {
  deliverable_code: string;
  name: string;
}

interface NewDeliverableModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobCode: string;
  jobTitle: string;
  defaultDeliverableCode: string;
  onSubmit: (data: NewDeliverableFormData) => void;
}

export default function NewDeliverableModal({
  isOpen,
  onClose,
  jobCode,
  jobTitle,
  defaultDeliverableCode,
  onSubmit,
}: NewDeliverableModalProps) {
  const [deliverableCode, setDeliverableCode] = useState(defaultDeliverableCode);
  const [name, setName] = useState("");

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setDeliverableCode(defaultDeliverableCode);
      setName("");
    }
  }, [isOpen, defaultDeliverableCode]);

  if (!isOpen) return null;

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!deliverableCode.trim()) {
      toast.error("Please enter a Deliverable Code.");
      return;
    }

    if (!name.trim()) {
      toast.error("Please enter a Deliverable Name.");
      return;
    }

    const newDeliverable: NewDeliverableFormData = {
      deliverable_code: deliverableCode.trim(),
      name: name.trim(),
    };

    // Trigger confirmation toast
    toast.success(`Deliverable "${deliverableCode.trim()}" created successfully!`);

    // Submit and close modal
    onSubmit(newDeliverable);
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
              required
              autoFocus
            />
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
              <Plus size={16} />
              <span>Create Deliverable</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
