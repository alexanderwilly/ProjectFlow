"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import usersData from "@/db/users.json";
import styles from "./InviteMemberModal.module.css";

export interface User {
  id: string;
  full_name: string;
  email: string;
  skill_level: number;
}

export interface InviteMemberFormData {
  user_id: string;
  role: string;
}

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  enrolledUserIds: string[];
  onSubmit: (data: InviteMemberFormData) => void;
}

export default function InviteMemberModal({
  isOpen,
  onClose,
  projectName,
  enrolledUserIds,
  onSubmit,
}: InviteMemberModalProps) {
  // Filter out already enrolled users
  const availableUsers = useMemo(() => {
    const enrolledSet = new Set(enrolledUserIds);
    return (usersData as User[]).filter((u) => !enrolledSet.has(u.id));
  }, [enrolledUserIds]);

  const [selectedUserId, setSelectedUserId] = useState("");

  // Reset selection when modal opens
  useEffect(() => {
    if (isOpen) {
      if (availableUsers.length > 0) {
        setSelectedUserId(availableUsers[0].id);
      } else {
        setSelectedUserId("");
      }
    }
  }, [isOpen, availableUsers]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedUserId) {
      toast.error("Please select a user to invite.");
      return;
    }

    const invitedUser = availableUsers.find((u) => u.id === selectedUserId);
    const userName = invitedUser ? invitedUser.full_name : "User";

    onSubmit({
      user_id: selectedUserId,
      role: "Team Member",
    });

    toast.success(`${userName} has been invited to ${projectName}!`);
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
            <h2 className={styles.modalTitle}>Invite Team Member</h2>
            <p className={styles.modalSubtitle}>
              Add a new member to <strong>{projectName}</strong>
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
          {availableUsers.length === 0 ? (
            <div className={styles.emptyAlert}>
              All registered users in the workspace are already enrolled in this project.
            </div>
          ) : (
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Select User <span className={styles.requiredStar}>*</span>
              </label>
              <select
                className={styles.select}
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                required
                autoFocus
              >
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.email}) - Level {u.skill_level}
                  </option>
                ))}
              </select>
            </div>
          )}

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
              disabled={availableUsers.length === 0}
            >
              Invite
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
