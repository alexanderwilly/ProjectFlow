"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./NewProjectModal.module.css";
import { NAME_MAX_LENGTH } from "@/lib/forms";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface NewProjectFormData {
  name: string;
  start_date: string;
  end_date: string;
  /** Only administrators choose a leader; everyone else leads what they create. */
  project_leader_uid?: string;
}

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: NewProjectFormData) => void;
}

interface SelectableUser {
  id: string;
  full_name: string;
  email: string;
  is_admin?: boolean;
}

export default function NewProjectModal({
  isOpen,
  onClose,
  onSubmit,
}: NewProjectModalProps) {
  const { user } = useAuth();
  const isAdmin = !!user?.is_admin;

  // Get today's ISO date string
  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  // Compute default end date (today + 14 days)
  const defaultEndDateStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split("T")[0];
  }, []);

  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(defaultEndDateStr);
  const [projectLeaderUid, setProjectLeaderUid] = useState("");
  const [users, setUsers] = useState<SelectableUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  // Reset form and fetch users when modal opens
  useEffect(() => {
    if (isOpen) {
      setName("");
      setStartDate(todayStr);
      setEndDate(defaultEndDateStr);
      setProjectLeaderUid("");

      // The user list only feeds the administrator's leader dropdown.
      if (!isAdmin) return;

      setIsLoadingUsers(true);
      api
        .get("/users")
        .then((res) => {
          const list = res.data?.data || [];
          // Filter out admins since admins cannot be project leaders
          const nonAdmins = list.filter((u: any) => !u.is_admin);
          setUsers(nonAdmins);
        })
        .catch((err) => {
          console.error("Failed to load users for project leader selection:", err);
        })
        .finally(() => {
          setIsLoadingUsers(false);
        });
    }
  }, [isOpen, isAdmin, todayStr, defaultEndDateStr]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen);

  if (!isOpen) return null;

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter a Project Name.");
      return;
    }

    if (!startDate) {
      toast.error("Please select a Project Start Date.");
      return;
    }

    if (!endDate) {
      toast.error("Please select a Project End Date.");
      return;
    }

    if (startDate < todayStr) {
      toast.error("Start Date cannot be earlier than today.");
      return;
    }

    if (endDate < startDate) {
      toast.error("End Date must be on or after Start Date.");
      return;
    }

    if (isAdmin && !projectLeaderUid) {
      toast.error("Please select a Project Leader.");
      return;
    }

    const newProject: NewProjectFormData = {
      name: name.trim(),
      start_date: startDate,
      end_date: endDate,
      ...(isAdmin ? { project_leader_uid: projectLeaderUid } : {}),
    };

    // Submit and close modal
    onSubmit(newProject);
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
            <h2 className={styles.modalTitle}>Create New Project</h2>
            <p className={styles.modalSubtitle}>
              Add a new project to your workspace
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
          {/* Project Name */}
          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <label className={styles.label}>
              Project Name <span className={styles.requiredStar}>*</span>
            </label>
            <input
              type="text"
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Arcane Sweeper"
              maxLength={NAME_MAX_LENGTH}
              required
              autoFocus
            />
          </div>

          {/* Project Leader Selection */}
          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <label className={styles.label}>
              Project Leader {isAdmin && <span className={styles.requiredStar}>*</span>}
            </label>
            {isAdmin ? (
              <select
                className={styles.input}
                value={projectLeaderUid}
                onChange={(e) => setProjectLeaderUid(e.target.value)}
                required
                disabled={isLoadingUsers}
              >
                <option value="">
                  {isLoadingUsers ? "Loading eligible users..." : "-- Select Project Leader --"}
                </option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.email})
                  </option>
                ))}
              </select>
            ) : (
              <p className={styles.leaderNote}>
                You ({user?.full_name}) will be the project leader.
              </p>
            )}
          </div>

          <div className={styles.formGrid}>
            {/* Start Date */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Start Date <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="date"
                className={styles.input}
                value={startDate}
                min={todayStr}
                max={endDate || undefined}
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
                min={startDate || todayStr}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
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
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
