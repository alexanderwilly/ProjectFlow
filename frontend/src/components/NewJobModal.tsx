"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X, Plus, AlertCircle, Clock } from "lucide-react";
import { toast } from "react-toastify";
import { getProjectEnrolledUsers, User } from "@/lib/data/jobs";
import styles from "./NewJobModal.module.css";

export interface NewJobFormData {
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
}

interface NewJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
  defaultJobCode: string;
  onSubmit: (data: NewJobFormData) => void;
}

export default function NewJobModal({
  isOpen,
  onClose,
  projectId,
  projectName,
  defaultJobCode,
  onSubmit,
}: NewJobModalProps) {
  // Form State
  const [jobCode, setJobCode] = useState(defaultJobCode);
  const [title, setTitle] = useState("");
  const [picUid, setPicUid] = useState("");
  const [type, setType] = useState<"quantitative" | "qualitative">("quantitative");
  const [minimalJobLevel, setMinimalJobLevel] = useState<number>(10);
  const [estimatedHours, setEstimatedHours] = useState<number>(40);

  // Load enrolled users for this project
  const enrolledUsers: User[] = useMemo(() => {
    if (!projectId) return [];
    return getProjectEnrolledUsers(projectId);
  }, [projectId]);

  // Reset form or set defaults on open
  useEffect(() => {
    if (isOpen) {
      setJobCode(defaultJobCode);
      setTitle("");
      setType("quantitative");
      setMinimalJobLevel(10);
      setEstimatedHours(40);

      if (enrolledUsers.length > 0) {
        setPicUid(enrolledUsers[0].id);
      } else {
        setPicUid("");
      }
    }
  }, [isOpen, defaultJobCode, enrolledUsers]);

  // Hide job modal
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

    if (!jobCode.trim()) {
      toast.error("Please provide a Job Code.");
      return;
    }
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

    const newJob: NewJobFormData = {
      job_code: jobCode.trim(),
      title: title.trim(),
      pic_uid: picUid,
      type,
      minimal_job_level: minimalJobLevel,
      estimated_hours: Number(estimatedHours),
    };

    // Trigger Toastify notification
    toast.success(`Job "${jobCode.trim()}" created successfully!`);

    // Submit and close
    onSubmit(newJob);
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
            <h2 className={styles.modalTitle}>Create New Job</h2>
            <p className={styles.modalSubtitle}>
              Add a new job to <strong>{projectName}</strong>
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
            {/* Job Code */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Job Code <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="text"
                className={`${styles.input} ${styles.inputCode}`}
                value={jobCode}
                onChange={(e) => setJobCode(e.target.value)}
                placeholder="e.g. JOB1"
                required
              />
            </div>

            {/* Job Type */}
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

            {/* Title */}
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

            {/* Person in Charge (PIC) */}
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

            {/* Minimal Job Level */}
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

            {/* Estimated Hours */}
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
              <Plus size={16} />
              <span>Create Job</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
