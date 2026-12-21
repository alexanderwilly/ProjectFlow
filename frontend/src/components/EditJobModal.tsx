"use client";

import React, { useState, useEffect } from "react";
import { X, AlertCircle, Clock, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { ProjectEnrolledUser } from "@/components/NewJobModal";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import { parseIntegerField, parseNumericField, type NumericFieldValue, NAME_MAX_LENGTH } from "@/lib/forms";
import styles from "./EditJobModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface EditJobFormData {
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
  start_date?: string;
  end_date?: string;
}

interface EditJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  jobId?: string;
  projectName: string;
  projectStartDate?: string;
  projectEndDate?: string;
  initialData: EditJobFormData;
  enrolledUsers?: ProjectEnrolledUser[];
  onSuccess?: () => void | Promise<void>;
  onDeleteSuccess?: () => void | Promise<void>;
  onSubmit?: (data: EditJobFormData) => void | Promise<void>;
  isJobOverdue?: boolean;
}

export default function EditJobModal({
  isJobOverdue,
  isOpen,
  onClose,
  projectId,
  jobId,
  projectName,
  projectStartDate,
  projectEndDate,
  initialData,
  enrolledUsers,
  onSuccess,
  onDeleteSuccess,
  onSubmit,
}: EditJobModalProps) {
  // Form State initialized from initialData
  const [jobCode, setJobCode] = useState(initialData?.job_code || "");
  const [title, setTitle] = useState(initialData?.title || "");
  const [picUid, setPicUid] = useState(initialData?.pic_uid || "");
  const [type, setType] = useState<"quantitative" | "qualitative">(
    initialData?.type || "quantitative"
  );
  const [minimalJobLevel, setMinimalJobLevel] = useState<NumericFieldValue>(
    initialData?.minimal_job_level ?? 10
  );
  const [estimatedHours, setEstimatedHours] = useState<NumericFieldValue>(
    initialData?.estimated_hours ?? 40
  );
  const [startDate, setStartDate] = useState(initialData?.start_date || "");
  const [endDate, setEndDate] = useState(initialData?.end_date || "");
  const [reason, setReason] = useState("");

  // Dynamic project members state
  const [members, setMembers] = useState<ProjectEnrolledUser[]>(enrolledUsers || []);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch enrolled users if not supplied via props
  useEffect(() => {
    if (isOpen && (!enrolledUsers || enrolledUsers.length === 0) && projectId) {
      let isMounted = true;
      setIsLoadingMembers(true);
      api
        .get(`/projects/${projectId}/members`)
        .then((res) => {
          if (isMounted && res.data?.data) {
            setMembers(res.data.data);
          }
        })
        .catch((err) => {
          console.error("Failed to load project members:", err);
        })
        .finally(() => {
          if (isMounted) setIsLoadingMembers(false);
        });
      return () => {
        isMounted = false;
      };
    } else if (enrolledUsers && enrolledUsers.length > 0) {
      setMembers(enrolledUsers);
    }
  }, [isOpen, projectId, enrolledUsers]);

  // Sync state whenever modal opens or initialData changes
  useEffect(() => {
    if (isOpen && initialData) {
      setJobCode(initialData.job_code || "");
      setTitle(initialData.title || "");
      setPicUid(initialData.pic_uid || "");
      setType(initialData.type || "quantitative");
      setMinimalJobLevel(initialData.minimal_job_level ?? 10);
      setEstimatedHours(initialData.estimated_hours ?? 40);
      setStartDate(initialData.start_date || "");
      setEndDate(initialData.end_date || "");
      setReason("");
      setIsSubmitting(false);
      setIsConfirmDeleteOpen(false);
      setIsDeleting(false);
    }
  }, [isOpen, initialData]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen) return null;

  // Selected PIC info for warning check
  const selectedPic = members.find((u) => u.id === picUid);
  const isPicBelowMinLevel = selectedPic
    ? selectedPic.skill_level < (parseIntegerField(minimalJobLevel) ?? 0)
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
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) return;

    if (!title.trim()) {
      toast.error("Please enter a Job Title.");
      return;
    }
    if (!picUid) {
      toast.error("Please select a Person in Charge (PIC).");
      return;
    }
    const parsedMinimalJobLevel = parseIntegerField(minimalJobLevel);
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

    if (!reason.trim()) {
      toast.error("Please provide a reason for this change.");
      return;
    }

    const updatedJob: EditJobFormData = {
      job_code: jobCode,
      title: title.trim(),
      pic_uid: picUid,
      type,
      minimal_job_level: parsedMinimalJobLevel,
      estimated_hours: parsedEstimatedHours,
      start_date: startDate,
      end_date: endDate,
    };

    try {
      setIsSubmitting(true);

      // Backend API call if jobId & projectId exist
      if (jobId && projectId) {
        await api.patch(`/projects/${projectId}/jobs/${jobId}`, {
          title: updatedJob.title,
          pic_uid: updatedJob.pic_uid,
          type: updatedJob.type,
          minimal_job_level: updatedJob.minimal_job_level,
          estimated_hours: updatedJob.estimated_hours,
          start_date: updatedJob.start_date,
          end_date: updatedJob.end_date,
          reason: reason.trim(),
        });
      }

      toast.success(`Job "${jobCode}" updated successfully!`);

      if (onSubmit) {
        await onSubmit(updatedJob);
      }
      if (onSuccess) {
        await onSuccess();
      }

      onClose();
    } catch (err: any) {
      console.error("Failed to update job:", err);
      toast.error(err.response?.data?.message || "Failed to update job.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirm delete handler called from ConfirmDeleteModal
  const handleConfirmDelete = async () => {
    if (!projectId || !jobId) return;

    setIsDeleting(true);
    try {
      await api.delete(`/projects/${projectId}/jobs/${jobId}`);
      toast.success(`Job "${jobCode}" deleted successfully!`);
      setIsConfirmDeleteOpen(false);
      onClose();

      if (onDeleteSuccess) {
        await onDeleteSuccess();
      } else if (onSuccess) {
        await onSuccess();
      }
    } catch (err: any) {
      console.error("Failed to delete job:", err);
      toast.error(err.response?.data?.message || "Failed to delete job.");
    } finally {
      setIsDeleting(false);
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
            <h2 className={styles.modalTitle}>Edit Job</h2>
            <p className={styles.modalSubtitle}>
              Update job details for <strong>{jobCode}: {projectName}</strong>
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            disabled={isSubmitting}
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
                disabled={isSubmitting}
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
                maxLength={NAME_MAX_LENGTH}
                disabled={isSubmitting}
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
                disabled={isSubmitting || isLoadingMembers}
                required
              >
                {isLoadingMembers ? (
                  <option value="" disabled>
                    Loading project members...
                  </option>
                ) : members.length === 0 ? (
                  <option value="" disabled>
                    No assigned users found in this project
                  </option>
                ) : (
                  members.map((user) => (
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
                    {selectedPic?.full_name} is level {selectedPic?.skill_level}, below this
                    job&apos;s minimal level of {minimalJobLevel}. Pick a PIC at level{" "}
                    {minimalJobLevel} or above, or lower the minimal job level.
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
                placeholder="e.g. 10"
                onChange={(e) => setMinimalJobLevel(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>

            {/* Billable Hours (Editable) */}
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
                disabled={isSubmitting}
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
                min={projectStartDate || undefined}
                max={projectEndDate || undefined}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) {
                    setEndDate(e.target.value);
                  }
                }}
                disabled={isSubmitting}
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
                min={startDate || projectStartDate || undefined}
                max={projectEndDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={isSubmitting}
                required
              />
              <div className={styles.helperRow}>
                <span className={styles.helperPill}>
                  <Clock size={11} />
                  {durationDays} {durationDays === 1 ? "day" : "days"} timeline
                </span>
              </div>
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
                placeholder="e.g. Reassigned to balance workload after Ali went on leave"
                required
                disabled={isSubmitting || isDeleting}
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className={styles.modalFooter}>
            {jobId && projectId && (
              <button
                type="button"
                className={`${styles.btnDelete} ${isJobOverdue ? "lockedAction" : ""}`}
                onClick={() => setIsConfirmDeleteOpen(true)}
                disabled={isSubmitting || isDeleting || !!isJobOverdue}
                title={
                  isJobOverdue
                    ? "This job passed its deadline — extend it first, or ask the project leader to."
                    : "Delete Job"
                }
              >
                <Trash2 size={15} />
                <span>Delete Job</span>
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
              disabled={isSubmitting || isDeleting || isPicBelowMinLevel}
              title={
                isPicBelowMinLevel
                  ? "The selected PIC is below this job's minimal level"
                  : undefined
              }
            >
              {isSubmitting ? (
                <>
                  <span className={styles.btnSpinner} />
                  <span>Saving changes...</span>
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
        title="Delete Job"
        itemType="job"
        itemCode={jobCode}
        itemName={title}
        warningMessage="This will permanently delete this job along with all associated deliverables, tasks, and validation records. This action cannot be undone."
        confirmBtnText="Delete Job"
        isDeleting={isDeleting}
      />
    </div>
  );
}
