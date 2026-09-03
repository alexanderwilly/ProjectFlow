"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X, AlertCircle, Clock } from "lucide-react";
import { toast } from "react-toastify";
import { getProjectEnrolledUsers, User } from "@/lib/data/jobs";
import styles from "./EditJobModal.module.css";

export interface EditJobFormData {
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
}

interface EditJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
  initialData: EditJobFormData;
  onSubmit: (data: EditJobFormData) => void;
}

export default function EditJobModal({
  isOpen,
  onClose,
  projectId,
  projectName,
  initialData,
  onSubmit,
}: EditJobModalProps) {
  // Form State initialized from initialData
  const [jobCode, setJobCode] = useState(initialData?.job_code || "");
  const [title, setTitle] = useState(initialData?.title || "");
  const [picUid, setPicUid] = useState(initialData?.pic_uid || "");
  const [type, setType] = useState<"quantitative" | "qualitative">(
    initialData?.type || "quantitative"
  );
  const [minimalJobLevel, setMinimalJobLevel] = useState<number>(
    initialData?.minimal_job_level ?? 10
  );
  const [estimatedHours, setEstimatedHours] = useState<number>(
    initialData?.estimated_hours ?? 40
  );

  // Load enrolled users for this project
  const enrolledUsers: User[] = useMemo(() => {
    if (!projectId) return [];
    return getProjectEnrolledUsers(projectId);
  }, [projectId]);

  // Sync state whenever modal opens or initialData changes
  useEffect(() => {
    if (isOpen && initialData) {
      setJobCode(initialData.job_code);
      setTitle(initialData.title);
      setPicUid(initialData.pic_uid);
      setType(initialData.type);
      setMinimalJobLevel(initialData.minimal_job_level);
      setEstimatedHours(initialData.estimated_hours);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  // Selected PIC info for warning check
  const selectedPic = enrolledUsers.find((u) => u.id === picUid);
  const isPicBelowMinLevel = selectedPic
    ? selectedPic.skill_level < minimalJobLevel
    : false;

  // Working days calculation (8 hrs/day)
  const workingDays = (estimatedHours / 8).toFixed(1);

  // Form Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("Please enter a Job Title.");
      return;
    }
    if (!picUid) {
      toast.error("Please select a Person in Charge (PIC).");
      return;
    }
    if (minimalJobLevel < 1 || minimalJobLevel > 20) {
      toast.error("Minimal Job Level must be between 1 and 20.");
      return;
    }
    if (estimatedHours <= 0) {
      toast.error("Estimated Hours must be greater than 0.");
      return;
    }

    const updatedJob: EditJobFormData = {
      job_code: jobCode,
      title: title.trim(),
      pic_uid: picUid,
      type,
      minimal_job_level: minimalJobLevel,
      estimated_hours: Number(estimatedHours),
    };

    // Trigger Toastify notification
    toast.success(`Job "${jobCode}" updated successfully!`);

    // Submit and close
    onSubmit(updatedJob);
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
            <h2 className={styles.modalTitle}>Edit Job</h2>
            <p className={styles.modalSubtitle}>
              Update job details for <strong>{jobCode}: {projectName}</strong>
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
            {/* Job Code (Uneditable) */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Job Code <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="text"
                className={`${styles.input} ${styles.inputCode} ${styles.inputDisabled}`}
                value={jobCode}
                disabled
                readOnly
                title="Job Code cannot be modified"
              />
            </div>

            {/* Job Type (Editable) */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Job Type <span className={styles.requiredStar}>*</span>
              </label>
              <select
                className={styles.select}
                value={type}
                onChange={(e) =>
                  setType(e.target.value as "quantitative" | "qualitative")
                }
                required
              >
                <option value="quantitative">Quantitative</option>
                <option value="qualitative">Qualitative</option>
              </select>
            </div>

            {/* Title (Editable) */}
            <div className={`${styles.formGroup} ${styles.fullWidth}`}>
              <label className={styles.label}>
                Job Title <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="text"
                className={styles.input}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Core Game Engine Architecture"
                required
                autoFocus
              />
            </div>

            {/* Person in Charge (PIC) (Editable) */}
            <div className={`${styles.formGroup} ${styles.fullWidth}`}>
              <label className={styles.label}>
                Person in Charge (PIC) <span className={styles.requiredStar}>*</span>
              </label>
              <select
                className={styles.select}
                value={picUid}
                onChange={(e) => setPicUid(e.target.value)}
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
              {isPicBelowMinLevel && (
                <div className={styles.warningNote}>
                  <AlertCircle size={14} />
                  <span>
                    Selected PIC (Level {selectedPic?.skill_level}) is below the Minimal Job Level ({minimalJobLevel}).
                  </span>
                </div>
              )}
            </div>

            {/* Minimal Job Level (Editable) */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Minimal Job Level (1 - 20) <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="number"
                min={1}
                max={20}
                className={styles.input}
                value={minimalJobLevel}
                onChange={(e) =>
                  setMinimalJobLevel(
                    Math.max(1, Math.min(20, parseInt(e.target.value) || 1))
                  )
                }
                required
              />
            </div>

            {/* Estimated Hours (Editable) */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Estimated Hours <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="number"
                min={1}
                step={0.5}
                className={styles.input}
                value={estimatedHours}
                onChange={(e) =>
                  setEstimatedHours(
                    Math.max(1, parseFloat(e.target.value) || 1)
                  )
                }
                required
              />
              <div className={styles.helperRow}>
                <span>1 working day = 8 hrs</span>
                <span className={styles.helperPill}>
                  <Clock size={11} />
                  {workingDays} days
                </span>
              </div>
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
