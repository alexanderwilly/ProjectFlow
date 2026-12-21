"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { ProjectEnrolledUser } from "@/components/NewJobModal";
import { parseIntegerField, type NumericFieldValue, CODE_MAX_LENGTH, NAME_MAX_LENGTH } from "@/lib/forms";
import styles from "./NewTaskModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface NewTaskFormData {
  task_code: string;
  name: string;
  start_date: string;
  end_date: string;
  weight: number;
  assignee_uid: string;
}

interface NewTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  jobId?: string;
  deliverableId?: string;
  deliverableCode: string;
  deliverableName: string;
  defaultTaskCode: string;
  /** Earliest allowed start: tasks sit inside their job's timeline. */
  jobStartDate?: string;
  projectEndDate?: string;
  enrolledUsers?: ProjectEnrolledUser[];
  onSuccess?: () => void | Promise<void>;
  onSubmit?: (data: NewTaskFormData) => void;
}

export default function NewTaskModal({
  isOpen,
  onClose,
  projectId,
  jobId,
  deliverableId,
  deliverableCode,
  deliverableName,
  defaultTaskCode,
  jobStartDate,
  projectEndDate,
  enrolledUsers = [],
  onSuccess,
  onSubmit,
}: NewTaskModalProps) {
  // Get today's ISO date string
  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);
  // A new task can't start in the past or before its job starts.
  const earliestStart = jobStartDate && jobStartDate > todayStr ? jobStartDate : todayStr;

  // Compute default end date (today + 7 days, capped at projectEndDate if applicable)
  const defaultEndDateStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    const calculated = d.toISOString().split("T")[0];
    if (projectEndDate && calculated > projectEndDate) {
      return projectEndDate;
    }
    return calculated;
  }, [projectEndDate]);

  // Form State
  const [taskCode, setTaskCode] = useState(defaultTaskCode);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(earliestStart);
  const [endDate, setEndDate] = useState(defaultEndDateStr);
  const [weight, setWeight] = useState<NumericFieldValue>("");
  const [assigneeUid, setAssigneeUid] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setTaskCode(defaultTaskCode);
      setName("");
      setStartDate(earliestStart);
      setEndDate(defaultEndDateStr < earliestStart ? earliestStart : defaultEndDateStr);
      setWeight("");
      setIsSubmitting(false);
      // No preselected assignee: choosing who does the work is deliberate.
      setAssigneeUid("");
    }
  }, [isOpen, defaultTaskCode, earliestStart, defaultEndDateStr, enrolledUsers]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen) return null;

  // Form Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!taskCode.trim()) {
      toast.error("Please enter a Task Code.");
      return;
    }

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

    if (startDate < todayStr) {
      toast.error("Start Date cannot be earlier than today.");
      return;
    }

    if (jobStartDate && startDate < jobStartDate) {
      toast.error(`Start Date cannot be before the job starts (${jobStartDate}).`);
      return;
    }

    if (endDate < startDate) {
      toast.error("End Date must be on or after Start Date.");
      return;
    }

    if (projectEndDate && endDate > projectEndDate) {
      toast.error(`End Date cannot exceed overall project deadline (${projectEndDate}).`);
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

    const payload: NewTaskFormData = {
      task_code: taskCode.trim(),
      name: name.trim(),
      start_date: startDate,
      end_date: endDate,
      weight: parsedWeight,
      assignee_uid: assigneeUid,
    };

    if (projectId && jobId && deliverableId) {
      setIsSubmitting(true);
      try {
        await api.post(
          `/projects/${projectId}/jobs/${jobId}/deliverables/${deliverableId}/tasks`,
          payload
        );
        toast.success(`Task "${taskCode.trim()}" created successfully!`);
        if (onSuccess) await onSuccess();
        onClose();
      } catch (err: any) {
        console.error("Failed to create task:", err);
        toast.error(err.response?.data?.message || "Failed to create task.");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      toast.success(`Task "${taskCode.trim()}" created successfully!`);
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
            <h2 className={styles.modalTitle}>Create New Task</h2>
            <p className={styles.modalSubtitle}>
              Add a new task to <strong>{deliverableCode}: {deliverableName}</strong>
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
            {/* Task Code */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Task Code <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="text"
                className={`${styles.input} ${styles.inputCode}`}
                value={taskCode}
                onChange={(e) => setTaskCode(e.target.value)}
                placeholder="e.g. TASK1"
                maxLength={CODE_MAX_LENGTH}
                required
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
                placeholder="e.g. 5"
                onChange={(e) => setWeight(e.target.value)}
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
                maxLength={NAME_MAX_LENGTH}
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
                min={earliestStart}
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
                min={startDate || earliestStart}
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
                {/* Always present, so an unselected assignee shows as
                    unselected rather than the browser falling back to the
                    first member in the list. */}
                <option value="" disabled>
                  {enrolledUsers.length === 0
                    ? "No assigned users found in this project"
                    : "-- Select an Assignee --"}
                </option>
                {enrolledUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.full_name} - (Level {user.skill_level})
                  </option>
                ))}
              </select>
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
                "Create Task"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
