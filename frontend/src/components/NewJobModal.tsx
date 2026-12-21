"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X, AlertCircle, Calendar } from "lucide-react";
import { toast } from "react-toastify";
import { parseIntegerField, parseNumericField, type NumericFieldValue, CODE_MAX_LENGTH, NAME_MAX_LENGTH } from "@/lib/forms";
import styles from "./NewJobModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface ProjectEnrolledUser {
  id: string;
  full_name: string;
  email: string;
  skill_level: number;
  role?: string;
}

export interface NewJobFormData {
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
  start_date: string;
  end_date: string;
}

interface NewJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
  defaultJobCode: string;
  projectStartDate?: string;
  projectEndDate?: string;
  enrolledUsers?: ProjectEnrolledUser[];
  onSubmit: (data: NewJobFormData) => void;
}

export default function NewJobModal({
  isOpen,
  onClose,
  projectId,
  projectName,
  defaultJobCode,
  projectStartDate,
  projectEndDate,
  enrolledUsers = [],
  onSubmit,
}: NewJobModalProps) {
  // Today date reference
  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  // Compute default start date
  const defaultStartDate = useMemo(() => {
    if (projectStartDate && projectStartDate > todayStr) {
      return projectStartDate;
    }
    return todayStr;
  }, [projectStartDate, todayStr]);

  // Compute default end date (start date + 14 days, capped at projectEndDate if set)
  const defaultEndDate = useMemo(() => {
    const d = new Date(defaultStartDate);
    d.setDate(d.getDate() + 14);
    const calculated = d.toISOString().split("T")[0];
    if (projectEndDate && calculated > projectEndDate) {
      return projectEndDate;
    }
    return calculated;
  }, [defaultStartDate, projectEndDate]);

  // Form State
  const [jobCode, setJobCode] = useState(defaultJobCode);
  const [title, setTitle] = useState("");
  const [picUid, setPicUid] = useState("");
  const [type, setType] = useState<"quantitative" | "qualitative">("quantitative");
  // Empty by default and held as raw input, so the box can be cleared instead
  // of snapping to a number the user never chose.
  const [minimalJobLevel, setMinimalJobLevel] = useState<NumericFieldValue>("");
  const [estimatedHours, setEstimatedHours] = useState<NumericFieldValue>("");
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);

  // Reset form or set defaults on open
  useEffect(() => {
    if (isOpen) {
      setJobCode(defaultJobCode);
      setTitle("");
      setType("quantitative");
      setMinimalJobLevel("");
      setEstimatedHours("");
      setStartDate(defaultStartDate);
      setEndDate(defaultEndDate);
      // No preselected PIC: picking one is a deliberate choice, and the level
      // rule means the first member in the list is often not eligible anyway.
      setPicUid("");
    }
  }, [isOpen, defaultJobCode, defaultStartDate, defaultEndDate, enrolledUsers]);

  // Hide job modal
  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen);

  if (!isOpen) return null;

  // Selected PIC info for warning check
  const selectedPic = enrolledUsers.find((u) => u.id === picUid);
  const parsedMinimalJobLevel = parseIntegerField(minimalJobLevel);
  const isPicBelowMinLevel =
    selectedPic && parsedMinimalJobLevel !== null
      ? selectedPic.skill_level < parsedMinimalJobLevel
      : false;

  // Duration in calendar days from start and end dates
  const durationDays = (() => {
    if (!startDate || !endDate) return 0;
    const s = new Date(startDate).getTime();
    const e = new Date(endDate).getTime();
    if (isNaN(s) || isNaN(e) || e < s) return 0;
    return Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
  })();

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
    if (parsedMinimalJobLevel === null) {
      toast.error("Please enter a Minimal Job Level.");
      return;
    }
    if (!Number.isInteger(parsedMinimalJobLevel) || parsedMinimalJobLevel < 1 || parsedMinimalJobLevel > 20) {
      toast.error("Minimal Job Level must be a whole number between 1 and 20.");
      return;
    }
    const parsedEstimatedHours = parseNumericField(estimatedHours);
    if (parsedEstimatedHours === null) {
      toast.error("Please enter the Billable Hours.");
      return;
    }
    if (parsedEstimatedHours <= 0) {
      toast.error("Billable Hours must be greater than 0.");
      return;
    }
    if (!Number.isInteger(parsedEstimatedHours)) {
      toast.error("Billable Hours must be a whole number.");
      return;
    }
    // The PIC owns the job, so they must be qualified for it. Task assignees
    // inside the job are not level-gated.
    if (isPicBelowMinLevel) {
      toast.error(
        `${selectedPic?.full_name} is level ${selectedPic?.skill_level} and cannot be the PIC of a level ${parsedMinimalJobLevel} job.`
      );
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
    if (projectStartDate && startDate < projectStartDate) {
      toast.error(`Start Date cannot be earlier than project start date (${projectStartDate}).`);
      return;
    }
    if (projectEndDate && endDate > projectEndDate) {
      toast.error(`End Date cannot exceed overall project deadline (${projectEndDate}).`);
      return;
    }

    const newJob: NewJobFormData = {
      job_code: jobCode.trim(),
      title: title.trim(),
      pic_uid: picUid,
      type,
      minimal_job_level: parsedMinimalJobLevel,
      estimated_hours: parsedEstimatedHours,
      start_date: startDate,
      end_date: endDate,
    };

    // No success toast here: the caller reports the real outcome once the API
    // has answered, so announcing it now would lie whenever the request fails.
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
                maxLength={CODE_MAX_LENGTH}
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
                maxLength={NAME_MAX_LENGTH}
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
                {/* Always present, so an unselected PIC shows as unselected
                    rather than the browser falling back to the first member. */}
                <option value="" disabled>
                  {enrolledUsers.length === 0
                    ? "No assigned users found in this project"
                    : "-- Select a Person in Charge --"}
                </option>
                {enrolledUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.full_name} - (Level {user.skill_level})
                  </option>
                ))}
              </select>
              {isPicBelowMinLevel && (
                <div className={styles.warningNote}>
                  <AlertCircle size={14} />
                  <span>
                    {selectedPic?.full_name} is level {selectedPic?.skill_level}, below this
                    job&apos;s minimal level of {parsedMinimalJobLevel}. Pick a PIC at level{" "}
                    {parsedMinimalJobLevel} or above, or lower the minimal job level.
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
                placeholder="e.g. 10"
                onChange={(e) => setMinimalJobLevel(e.target.value)}
                required
              />
            </div>

            {/* Billable Hours */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Billable Hours <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="number"
                min={1}
                step={1}
                className={styles.input}
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="e.g. 40"
                required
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
                min={projectStartDate || todayStr}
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
                min={startDate || projectStartDate || todayStr}
                max={projectEndDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
              <div className={styles.helperRow}>
                <span className={styles.helperPill}>
                  <Calendar size={11} />
                  {durationDays} {durationDays === 1 ? "day" : "days"} timeline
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
            <button
              type="submit"
              className={styles.btnSubmit}
              disabled={isPicBelowMinLevel}
              title={
                isPicBelowMinLevel
                  ? "The selected PIC is below this job's minimal level"
                  : "Create Job"
              }
            >
              Create Job
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
