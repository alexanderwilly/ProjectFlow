"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import { getProjectEnrolledUsers, User } from "@/lib/data/jobs";
import styles from "./EditTaskModal.module.css";

export interface EditTaskFormData {
  id: string;
  task_code: string;
  name: string;
  start_date: string;
  end_date: string;
  weight: number;
  assignee_uid: string;
}

interface EditTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  deliverableCode: string;
  deliverableName: string;
  initialData: {
    id: string;
    task_code: string;
    name: string;
    start_date: string;
    end_date: string;
    weight: number;
    assignee_uid: string;
  };
  projectEndDate?: string;
  onSubmit: (data: EditTaskFormData) => void;
}

export default function EditTaskModal({
  isOpen,
  onClose,
  projectId,
  deliverableCode,
  deliverableName,
  initialData,
  projectEndDate,
  onSubmit,
}: EditTaskModalProps) {
  // Form State initialized from initialData
  const [taskCode, setTaskCode] = useState(initialData?.task_code || "");
  const [name, setName] = useState(initialData?.name || "");
  const [startDate, setStartDate] = useState(initialData?.start_date || "");
  const [endDate, setEndDate] = useState(initialData?.end_date || "");
  const [weight, setWeight] = useState<number>(initialData?.weight ?? 5);
  const [assigneeUid, setAssigneeUid] = useState(initialData?.assignee_uid || "");

  // Load enrolled users for this project
  const enrolledUsers: User[] = useMemo(() => {
    if (!projectId) return [];
    return getProjectEnrolledUsers(projectId);
  }, [projectId]);

  // Sync state when modal opens or initialData changes
  useEffect(() => {
    if (isOpen && initialData) {
      setTaskCode(initialData.task_code);
      setName(initialData.name);
      setStartDate(initialData.start_date);
      setEndDate(initialData.end_date);
      setWeight(initialData.weight ?? 5);
      setAssigneeUid(initialData.assignee_uid);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  // Form Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter a Task Name.");
      return;
    }

    if (!startDate) {
      toast.error("Please select a Start Date.");
      return;
    }

    if (!endDate) {
      toast.error("Please select an End Date.");
      return;
    }

    if (endDate < startDate) {
      toast.error("End Date must be on or after Start Date.");
      return;
    }

    if (projectEndDate && endDate > projectEndDate) {
      toast.error(
        `End Date cannot exceed overall project deadline (${projectEndDate}).`
      );
      return;
    }

    if (weight < 1 || weight > 10) {
      toast.error("Task weight must be an integer between 1 and 10.");
      return;
    }

    if (!assigneeUid) {
      toast.error("Please select an Assignee.");
      return;
    }

    const updatedTask: EditTaskFormData = {
      id: initialData.id,
      task_code: taskCode,
      name: name.trim(),
      start_date: startDate,
      end_date: endDate,
      weight: Math.round(weight),
      assignee_uid: assigneeUid,
    };

    // Trigger Toastify notification
    toast.success(`Task "${taskCode}" updated successfully!`);

    // Submit and close
    onSubmit(updatedTask);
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
            <h2 className={styles.modalTitle}>Edit Task</h2>
            <p className={styles.modalSubtitle}>
              Update task details for{" "}
              <strong>
                {deliverableCode}: {deliverableName}
              </strong>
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
          <div className={styles.formGrid}>
            {/* Task Code (Uneditable) */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Task Code <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="text"
                className={`${styles.input} ${styles.inputCode} ${styles.inputDisabled}`}
                value={taskCode}
                disabled
                readOnly
                title="Task Code cannot be modified"
              />
            </div>

            {/* Weight */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Weight (1 - 10) <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="number"
                min={1}
                max={10}
                step={1}
                className={styles.input}
                value={weight}
                onChange={(e) =>
                  setWeight(
                    Math.max(1, Math.min(10, parseInt(e.target.value) || 1))
                  )
                }
                required
              />
            </div>

            {/* Task Name */}
            <div className={`${styles.formGroup} ${styles.fullWidth}`}>
              <label className={styles.label}>
                Task Name <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="text"
                className={styles.input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Implement Finite State Machine Router"
                required
                autoFocus
              />
            </div>

            {/* Start Date */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Start Date <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="date"
                className={styles.input}
                value={startDate}
                max={projectEndDate || undefined}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) {
                    setEndDate(e.target.value);
                  }
                }}
                required
              />
            </div>

            {/* End Date */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                End Date <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="date"
                className={styles.input}
                value={endDate}
                min={startDate || undefined}
                max={projectEndDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>

            {/* Assignee */}
            <div className={`${styles.formGroup} ${styles.fullWidth}`}>
              <label className={styles.label}>
                Assignee <span className={styles.requiredStar}>*</span>
              </label>
              <select
                className={styles.select}
                value={assigneeUid}
                onChange={(e) => setAssigneeUid(e.target.value)}
                required
              >
                {enrolledUsers.length === 0 ? (
                  <option value="" disabled>
                    No assigned users found in this project
                  </option>
                ) : (
                  enrolledUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.full_name} - (Level {user.skill_level})
                    </option>
                  ))
                )}
              </select>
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
