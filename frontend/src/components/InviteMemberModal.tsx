"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import styles from "./InviteMemberModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface User {
  id: string;
  full_name: string;
  email: string;
  skill_level: number;
  is_admin?: boolean;
}

export interface InviteMemberFormData {
  user_id: string;
  role: string;
}

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
  projectName: string;
  enrolledUserIds: string[];
  onSuccess?: () => void | Promise<void>;
  onSubmit?: (data: InviteMemberFormData) => void | Promise<void>;
}

export default function InviteMemberModal({
  isOpen,
  onClose,
  projectId,
  projectName,
  enrolledUserIds,
  onSuccess,
  onSubmit,
}: InviteMemberModalProps) {
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch all users on open
  useEffect(() => {
    if (isOpen) {
      let isMounted = true;
      setIsLoadingUsers(true);
      api
        .get("/users")
        .then((res) => {
          if (isMounted && res.data?.data) {
            setAllUsers(res.data.data);
          }
        })
        .catch((err) => {
          console.error("Failed to fetch users directory:", err);
        })
        .finally(() => {
          if (isMounted) setIsLoadingUsers(false);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [isOpen]);

  // Filter out already enrolled users, and administrators — admins sit outside
  // the project role model and are rejected by the API (the same way they
  // cannot be made project leaders).
  const availableUsers = useMemo(() => {
    const enrolledSet = new Set(enrolledUserIds);
    return allUsers.filter((u) => !enrolledSet.has(u.id) && !u.is_admin);
  }, [allUsers, enrolledUserIds]);

  // Reset selection when modal opens or availableUsers change
  useEffect(() => {
    if (isOpen) {
      if (availableUsers.length > 0) {
        setSelectedUserId(availableUsers[0].id);
      } else {
        setSelectedUserId("");
      }
      setIsSubmitting(false);
    }
  }, [isOpen, availableUsers]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) return;

    if (!selectedUserId) {
      toast.error("Please select a user to invite.");
      return;
    }

    const invitedUser = availableUsers.find((u) => u.id === selectedUserId);
    const userName = invitedUser ? invitedUser.full_name : "User";

    try {
      setIsSubmitting(true);

      if (projectId) {
        await api.post(`/projects/${projectId}/members`, {
          user_id: selectedUserId,
          role: "member",
        });
      }

      toast.success(`${userName} has been invited to ${projectName}!`);

      if (onSubmit) {
        await onSubmit({
          user_id: selectedUserId,
          role: "Team Member",
        });
      }
      if (onSuccess) {
        await onSuccess();
      }

      onClose();
    } catch (err: any) {
      console.error("Failed to invite member:", err);
      toast.error(err.response?.data?.message || "Failed to invite member.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={styles.modalBackdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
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
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          {isLoadingUsers ? (
            <div className={styles.emptyAlert}>
              Loading available workspace users...
            </div>
          ) : availableUsers.length === 0 ? (
            <div className={styles.emptyAlert}>
              Every eligible user in the workspace is already enrolled in this project.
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
                disabled={isSubmitting}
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
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.btnSubmit}
              disabled={isSubmitting || isLoadingUsers || availableUsers.length === 0}
            >
              {isSubmitting ? (
                <>
                  <span className={styles.btnSpinner} />
                  <span>Inviting...</span>
                </>
              ) : (
                "Invite"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
