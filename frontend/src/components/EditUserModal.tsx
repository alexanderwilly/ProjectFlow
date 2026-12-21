"use client";

import React, { useEffect, useState } from "react";
import { X, Mail, Award, KeyRound, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { parseIntegerField, type NumericFieldValue, NAME_MAX_LENGTH } from "@/lib/forms";
import styles from "./EditUserModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface EditableUser {
  id: string;
  full_name: string;
  email: string;
  skill_level: number;
  is_admin?: boolean;
}

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: EditableUser | null;
  /** True when `user` is the signed-in admin — their own admin flag is locked. */
  isSelf?: boolean;
  onSuccess?: () => void | Promise<void>;
}

export default function EditUserModal({
  isOpen,
  onClose,
  user,
  isSelf,
  onSuccess,
}: EditUserModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [skillLevel, setSkillLevel] = useState<NumericFieldValue>("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      setFullName(user.full_name || "");
      setEmail(user.email || "");
      setSkillLevel(user.skill_level ?? "");
      // Always blank: a filled value means "reset it", empty means "leave it".
      setPassword("");
      setShowPassword(false);
      setIsAdmin(!!user.is_admin);
      setIsSubmitting(false);
    }
  }, [isOpen, user]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!fullName.trim()) {
      toast.error("Please enter the user's Full Name.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid Email Address.");
      return;
    }

    const parsedSkillLevel = parseIntegerField(skillLevel);
    if (parsedSkillLevel === null) {
      toast.error("Please enter a Skill Level.");
      return;
    }
    if (!Number.isInteger(parsedSkillLevel) || parsedSkillLevel < 1 || parsedSkillLevel > 20) {
      toast.error("Skill level must be a whole number between 1 and 20.");
      return;
    }

    if (password && password.length < 6) {
      toast.error("A new password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.patch(`/users/${user.id}`, {
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        skill_level: parsedSkillLevel,
        // Omitted entirely when blank, so the API leaves the password alone.
        ...(password ? { password } : {}),
        ...(isSelf ? {} : { is_admin: isAdmin }),
      });

      toast.success(`User "${fullName.trim()}" updated successfully!`);
      if (onSuccess) await onSuccess();
      onClose();
    } catch (err: unknown) {
      const apiMessage = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message;
      toast.error(apiMessage || (err as Error)?.message || "Failed to update user.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={styles.modalBackdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className={styles.modalContent} role="dialog" aria-modal="true">
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <h2 className={styles.modalTitle}>Edit User</h2>
            <p className={styles.modalSubtitle}>
              Update the profile, reset the password, or change administrator access.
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

        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formGroup}>
            <label htmlFor="editUserName" className={styles.label}>
              Full Name <span className={styles.required}>*</span>
            </label>
            <input
              id="editUserName"
              maxLength={NAME_MAX_LENGTH}
              type="text"
              className={styles.input}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="editUserEmail" className={styles.label}>
              Email Address <span className={styles.required}>*</span>
            </label>
            <div className={styles.inputWrapper}>
              <Mail size={16} className={styles.inputIcon} />
              <input
                id="editUserEmail"
                maxLength={NAME_MAX_LENGTH}
                type="email"
                className={styles.input}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
            <span className={styles.helperText}>
              Changing this updates the address they sign in with.
            </span>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="editUserSkill" className={styles.label}>
              Skill Level (1 - 20) <span className={styles.required}>*</span>
            </label>
            <div className={styles.inputWrapper}>
              <Award size={16} className={styles.inputIcon} />
              <input
                id="editUserSkill"
                type="number"
                min={1}
                max={20}
                step={1}
                className={styles.input}
                value={skillLevel}
                placeholder="e.g. 10"
                onChange={(e) => setSkillLevel(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
            <span className={styles.helperText}>
              A job PIC must be at or above their job&apos;s minimal level.
            </span>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="editUserPassword" className={styles.label}>
              Reset Password <span className={styles.helperText}>(Optional)</span>
            </label>
            <div className={styles.inputWrapper}>
              <KeyRound size={16} className={styles.inputIcon} />
              <input
                id="editUserPassword"
                type={showPassword ? "text" : "password"}
                className={styles.input}
                value={password}
                placeholder="Leave blank to keep the current password"
                autoComplete="new-password"
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>
              <span>Administrator Access</span>
            </label>
            <label className={styles.toggleRow}>
              <input
                type="checkbox"
                className={styles.toggleInput}
                checked={isAdmin}
                onChange={(e) => setIsAdmin(e.target.checked)}
                disabled={isSubmitting || !!isSelf}
              />
              <span className={styles.toggleText}>
                <strong>{isAdmin ? "Administrator" : "Standard user"}</strong>
                <span className={styles.toggleHint}>
                  {isSelf
                    ? "You cannot change your own administrator access."
                    : isAdmin
                    ? "Granting this is one-way here: once they are an administrator, no other administrator can edit, demote or delete their account. Removing it again means going into Supabase directly."
                    : "Administrators manage users and projects. They cannot be project leaders, job PICs or project members, so this cannot be granted while the user holds any project role."}
                </span>
              </span>
            </label>
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.btnCancel}
              onClick={onClose}
              disabled={isSubmitting}
            >
              <span>Cancel</span>
            </button>
            <button type="submit" className={styles.btnSubmit} disabled={isSubmitting}>
              <ShieldCheck size={15} />
              <span>{isSubmitting ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
