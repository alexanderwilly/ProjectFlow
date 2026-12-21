"use client";

import React, { useState, useEffect } from "react";
import { X, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { ProjectEnrolledUser } from "@/components/NewJobModal";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import { parseIntegerField, type NumericFieldValue, NAME_MAX_LENGTH } from "@/lib/forms";
import styles from "./EditTaskModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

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
  jobId?: string;
  deliverableId?: string;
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
  /** Earliest allowed start: tasks sit inside their job's timeline. */
  jobStartDate?: string;
  projectEndDate?: string;
  enrolledUsers?: ProjectEnrolledUser[];
  onSuccess?: () => void | Promise<void>;
  onSubmit?: (data: EditTaskFormData) => void;
}

export default function EditTaskModal({
  isOpen,
  onClose,
  projectId,
  jobId,
  deliverableId,
  deliverableCode,
  deliverableName,
  initialData,
  jobStartDate,
  projectEndDate,
  enrolledUsers = [],
  onSuccess,
  onSubmit,
}: EditTaskModalProps) {
  // Form State initialized from initialData
  const [taskCode, setTaskCode] = useState(initialData?.task_code || "");
  const [name, setName] = useState(initialData?.name || "");
  const [startDate, setStartDate] = useState(initialData?.start_date || "");
  const [endDate, setEndDate] = useState(initialData?.end_date || "");
  const [weight, setWeight] = useState<NumericFieldValue>(initialData?.weight ?? 5);
  const [assigneeUid, setAssigneeUid] = useState(initialData?.assignee_uid || "");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);

  // Sync state when modal opens or initialData changes
  useEffect(() => {
    if (isOpen && initialData) {
      setTaskCode(initialData.task_code);
      setName(initialData.name);
      setStartDate(initialData.start_date);
      setEndDate(initialData.end_date);
      setWeight(initialData.weight ?? 5);
      setAssigneeUid(initialData.assignee_uid);
      setReason("");
      setIsSubmitting(false);
      setIsDeleting(false);
      setIsConfirmDeleteOpen(false);
    }
  }, [isOpen, initialData]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen) return null;

  // Form Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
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

    if (jobStartDate && startDate < jobStartDate) {
      toast.error(`Start Date cannot be before the job starts (${jobStartDate}).`);
      return;
    }

    if (projectEndDate && endDate > projectEndDate) {
      toast.error(
        `End Date cannot exceed overall project deadline (${projectEndDate}).`
      );
      return;
    }

    const parsedWeight = parseIntegerField(weight);
    if (parsedWeight === null) {
      toast.error("Please enter a Task Weight.");
      return;
    }
    if (!Number.isInteger(parsedWeight) || parsedWeight < 1 || parsedWeight > 10) {
      toast.error("Task weight must be a whole number between 1 and 10.");
      return;
    }

    if (!assigneeUid) {
      toast.error("Please select an Assignee.");
      return;
    }

    if (!reason.trim()) {
      toast.error("Please provide a reason for this change.");
      return;
    }

    const payload = {
      name: name.trim(),
      start_date: startDate,
      end_date: endDate,
      weight: parsedWeight,
      assignee_uid: assigneeUid,
      reason: reason.trim(),
    };

    if (projectId && jobId && deliverableId) {
      setIsSubmitting(true);
      try {
        await api.patch(
          `/projects/${projectId}/jobs/${jobId}/deliverables/${deliverableId}/tasks/${initialData.id}`,
          payload
        );
        toast.success(`Task "${taskCode}" updated successfully!`);
        if (onSuccess) await onSuccess();
        onClose();
      } catch (err: any) {
        console.error("Failed to update task:", err);
        toast.error(err.response?.data?.message || "Failed to update task.");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      const updatedTask: EditTaskFormData = {
        id: initialData.id,
        task_code: taskCode,
        name: name.trim(),
        start_date: startDate,
        end_date: endDate,
        weight: parsedWeight,
        assignee_uid: assigneeUid,
      };
      toast.success(`Task "${taskCode}" updated successfully!`);
      if (onSubmit) onSubmit(updatedTask);
      onClose();
    }
  };

  // Delete Task Handler confirmed via ConfirmDeleteModal
  const handleConfirmDelete = async () => {
    if (projectId && jobId && deliverableId) {
      setIsDeleting(true);
      try {
        await api.delete(
          `/projects/${projectId}/jobs/${jobId}/deliverables/${deliverableId}/tasks/${initialData.id}`
        );
        toast.success(`Task "${taskCode}" deleted successfully!`);
        setIsConfirmDeleteOpen(false);
        if (onSuccess) await onSuccess();
        onClose();
      } catch (err: any) {
        console.error("Failed to delete task:", err);
        toast.error(err.response?.data?.message || "Failed to delete task.");
      } finally {
        setIsDeleting(false);
      }
    } else {
      toast.info("Task deletion simulated.");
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
            disabled={isSubmitting || isDeleting}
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
                onChange={(e) => setWeight(e.target.value)}
                required
                disabled={isSubmitting || isDeleting}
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
                maxLength={NAME_MAX_LENGTH}
                required
                autoFocus
                disabled={isSubmitting || isDeleting}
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
                min={jobStartDate || undefined}
                max={projectEndDate || undefined}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) {
                    setEndDate(e.target.value);
                  }
                }}
                required
                disabled={isSubmitting || isDeleting}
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
                disabled={isSubmitting || isDeleting}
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
                disabled={isSubmitting || isDeleting}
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

            {/* Reason for Change — spans both grid columns */}
            <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
              <label className={styles.label}>
                Reason for Change <span className={styles.requiredStar}>*</span>
              </label>
              <textarea
                className={styles.textarea}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Reassigned to Siti while Ahmad is on leave"
                required
                disabled={isSubmitting || isDeleting}
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className={styles.modalFooter}>
            {projectId && jobId && deliverableId && (
              <button
                type="button"
                className={styles.btnDelete}
                onClick={() => setIsConfirmDeleteOpen(true)}
                disabled={isSubmitting || isDeleting}
                title="Delete Task"
              >
                <Trash2 size={15} />
                <span>Delete Task</span>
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
        title="Delete Task"
        itemType="task"
        itemCode={taskCode}
        itemName={name}
        warningMessage="This will permanently remove this task and all associated validator logs. This action cannot be undone."
        confirmBtnText="Delete Task"
        isDeleting={isDeleting}
      />
    </div>
  );
}
