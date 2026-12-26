"use client";

import React, { useState, useEffect } from "react";
import { Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import styles from "./EditProjectModal.module.css";
import { NAME_MAX_LENGTH } from "@/lib/forms";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface EditProjectFormData {
  name: string;
  end_date: string;
  project_leader_uid?: string;
  reason?: string;
  is_disabled?: boolean;
}

interface EditProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
  initialData: {
    name: string;
    start_date: string;
    end_date: string;
    project_leader_uid?: string;
    project_leader_name?: string;
    is_disabled?: boolean;
  };
  onSuccess?: () => void | Promise<void>;
  onDeleteSuccess?: () => void | Promise<void>;
  onSubmit?: (data: EditProjectFormData) => void | Promise<void>;
}

interface SelectableUser {
  id: string;
  full_name: string;
  email: string;
  is_admin?: boolean;
}

export default function EditProjectModal({
  isOpen,
  onClose,
  projectId,
  initialData,
  onSuccess,
  onDeleteSuccess,
  onSubmit,
}: EditProjectModalProps) {
  const [name, setName] = useState(initialData?.name || "");
  const [startDate, setStartDate] = useState(initialData?.start_date || "");
  const [endDate, setEndDate] = useState(initialData?.end_date || "");
  const [leaderUid, setLeaderUid] = useState(initialData?.project_leader_uid || "");
  const [reason, setReason] = useState("");
  const [isDisabled, setIsDisabled] = useState(Boolean(initialData?.is_disabled));
  const [users, setUsers] = useState<SelectableUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Sync state whenever modal opens or initialData changes
  useEffect(() => {
    if (isOpen && initialData) {
      setName(initialData.name || "");
      setStartDate(initialData.start_date || "");
      setEndDate(initialData.end_date || "");
      setLeaderUid(initialData.project_leader_uid || "");
      setReason("");
      setIsDisabled(Boolean(initialData.is_disabled));
      setIsSubmitting(false);
      setIsConfirmDeleteOpen(false);
      setIsDeleting(false);

      setIsLoadingUsers(true);
      api
        .get("/users")
        .then((res) => {
          const list = res.data?.data || [];
          const nonAdmins = list.filter((u: any) => !u.is_admin);
          setUsers(nonAdmins);
        })
        .catch((err) => {
          console.error("Failed to load users for leader reassignment:", err);
        })
        .finally(() => {
          setIsLoadingUsers(false);
        });
    }
  }, [isOpen, initialData]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen) return null;

  // Handle form submission with backend connectivity
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) return;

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

    const isLeaderChanged = Boolean(
      initialData?.project_leader_uid &&
      leaderUid &&
      leaderUid !== initialData.project_leader_uid
    );

    if (isLeaderChanged && !reason.trim()) {
      toast.error("Please provide a reason for changing the Project Leader.");
      return;
    }

    const updatedData: EditProjectFormData = {
      name: name.trim(),
      end_date: endDate,
      is_disabled: isDisabled,
      ...(leaderUid && leaderUid !== initialData?.project_leader_uid
        ? { project_leader_uid: leaderUid, reason: reason.trim() || undefined }
        : {}),
    };

    try {
      setIsSubmitting(true);

      if (projectId) {
        // Direct backend call to Supabase API
        await api.patch(`/projects/${projectId}`, updatedData);
        toast.success("Project details updated successfully!");
        if (onSuccess) {
          await onSuccess();
        }
      } else if (onSubmit) {
        // Custom onSubmit handler callback
        await onSubmit(updatedData);
        toast.success("Project details updated successfully!");
        if (onSuccess) {
          await onSuccess();
        }
      }

      onClose();
    } catch (err: any) {
      console.error("Failed to update project details:", err);
      toast.error(
        err.response?.data?.message || "Failed to update project details."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirm delete handler called from ConfirmDeleteModal
  const handleConfirmDelete = async () => {
    if (!projectId) return;

    setIsDeleting(true);
    try {
      await api.delete(`/projects/${projectId}`);
      toast.success(`Project "${name}" deleted successfully!`);
      setIsConfirmDeleteOpen(false);
      onClose();

      if (onDeleteSuccess) {
        await onDeleteSuccess();
      } else if (onSuccess) {
        await onSuccess();
      }
    } catch (err: any) {
      console.error("Failed to delete project:", err);
      toast.error(err.response?.data?.message || "Failed to delete project.");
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
    >
      <div className={styles.modalContent}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <h2 className={styles.modalTitle}>Edit Project Details</h2>
            <p className={styles.modalSubtitle}>
              Update the project name, timeline duration, and leadership.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            disabled={isSubmitting || isDeleting}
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
              maxLength={NAME_MAX_LENGTH}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting || isDeleting}
              required
            />
          </div>

          {/* Project Leader Selection */}
          <div className={styles.formGroup}>
            <label htmlFor="projectLeader" className={styles.label}>
              Project Leader <span className={styles.required}>*</span>
            </label>
            <select
              id="projectLeader"
              className={styles.input}
              value={leaderUid}
              onChange={(e) => setLeaderUid(e.target.value)}
              disabled={isSubmitting || isDeleting || isLoadingUsers}
              required
            >
              <option value="" disabled>
                {isLoadingUsers ? "Loading users..." : "-- Select Project Leader --"}
              </option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.email})
                </option>
              ))}
            </select>
          </div>

          {/* Reason for changing Project Leader */}
          {Boolean(
            initialData?.project_leader_uid &&
              leaderUid &&
              leaderUid !== initialData.project_leader_uid
          ) && (
            <div className={styles.formGroup}>
              <label htmlFor="changeReason" className={styles.label}>
                Reason for Changing Project Leader <span className={styles.required}>*</span>
              </label>
              <textarea
                id="changeReason"
                className={styles.input}
                rows={3}
                placeholder="Explain why the project leader is being reassigned..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={isSubmitting || isDeleting}
                required
              />
            </div>
          )}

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
                disabled={isSubmitting || isDeleting}
                required
              />
            </div>
          </div>

          {/* Project Status (view-only switch) */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              <span>Project Status</span>
            </label>
            <label className={styles.toggleRow}>
              <input
                type="checkbox"
                className={styles.toggleInput}
                checked={!isDisabled}
                onChange={(e) => setIsDisabled(!e.target.checked)}
                disabled={isSubmitting || isDeleting}
              />
              <span className={styles.toggleText}>
                <strong>{isDisabled ? "Disabled" : "Enabled"}</strong>
                <span className={styles.toggleHint}>
                  {isDisabled
                    ? "The project is view-only for everyone. No jobs, tasks, claims or validations can be changed until it is re-enabled."
                    : "Members can work on the project as normal. Disable it to make the whole project view-only."}
                </span>
              </span>
            </label>
          </div>

          {/* Footer Actions */}
          <div className={styles.modalFooter}>
            {projectId && (
              <button
                type="button"
                className={styles.btnDelete}
                onClick={() => setIsConfirmDeleteOpen(true)}
                disabled={isSubmitting || isDeleting}
                title="Delete Project"
              >
                <Trash2 size={15} />
                <span>Delete Project</span>
              </button>
            )}

            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={isSubmitting || isDeleting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting || isDeleting}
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
        title="Delete Project"
        itemType="project"
        itemName={initialData?.name}
        warningMessage="This will permanently delete this project along with all associated jobs, deliverables, tasks, and team enrollments. This action cannot be undone."
        confirmBtnText="Delete Project"
        isDeleting={isDeleting}
      />
    </div>
  );
}
