"use client";

import React, { useState, useEffect } from "react";
import { X, Eye, EyeOff } from "lucide-react";
import { toast } from "react-toastify";
import { parseIntegerField, type NumericFieldValue, NAME_MAX_LENGTH } from "@/lib/forms";
import styles from "./AddUserModal.module.css";
import { useEscapeKey } from "@/lib/useEscapeKey";

export interface AddUserFormData {
  full_name: string;
  email: string;
  password?: string;
  skill_level: number;
}

interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: AddUserFormData) => Promise<void> | void;
}

export default function AddUserModal({
  isOpen,
  onClose,
  onSubmit,
}: AddUserModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [skillLevel, setSkillLevel] = useState<NumericFieldValue>(10);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFullName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setSkillLevel(10);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Escape closes the dialog (not while a save is in flight).
  useEscapeKey(onClose, isOpen && !isSubmitting);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      toast.error("Please enter user's Full Name.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid Email Address.");
      return;
    }

    if (!password || password.length < 6) {
      toast.error("Please enter a password with at least 6 characters.");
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

    const userData: AddUserFormData = {
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      skill_level: parsedSkillLevel,
    };

    try {
      setIsSubmitting(true);
      await onSubmit(userData);
      onClose();
    } catch (err: any) {
      // Error is caught/handled by caller toast
    } finally {
      setIsSubmitting(false);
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
    >
      <div className={styles.modalContent}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerText}>
            <h2 className={styles.modalTitle}>Add New User</h2>
            <p className={styles.modalSubtitle}>
              Create a new user profile with skill level accreditation.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          {/* Full Name */}
          <div className={styles.formGroup}>
            <label htmlFor="userFullName" className={styles.label}>
              Full Name <span className={styles.required}>*</span>
            </label>
            <input
              id="userFullName"
              type="text"
              className={styles.input}
              placeholder="e.g. John Doe"
              maxLength={NAME_MAX_LENGTH}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={isSubmitting}
              required
              autoFocus
            />
          </div>

          {/* Email Address */}
          <div className={styles.formGroup}>
            <label htmlFor="userEmail" className={styles.label}>
              Email Address <span className={styles.required}>*</span>
            </label>
            <input
              id="userEmail"
              type="email"
              className={styles.input}
              placeholder="e.g. john.doe@example.com"
              maxLength={NAME_MAX_LENGTH}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          {/* Password */}
          <div className={styles.formGroup}>
            <label htmlFor="userPassword" className={styles.label}>
              Password <span className={styles.required}>*</span>
            </label>
            <div className={styles.passwordInputWrapper}>
              <input
                id="userPassword"
                type={showPassword ? "text" : "password"}
                className={styles.passwordInput}
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
                required
                minLength={6}
              />
              <button
                type="button"
                className={styles.passwordToggleBtn}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <span className={styles.hintText}>
              Custom password for Supabase Auth login credentials (min. 6 characters).
            </span>
          </div>

          {/* Skill Level */}
          <div className={styles.formGroup}>
            <label htmlFor="userSkillLevel" className={styles.label}>
              Skill Level (1 - 20) <span className={styles.required}>*</span>
            </label>
            <input
              id="userSkillLevel"
              type="number"
              min={1}
              max={20}
              className={styles.input}
              placeholder="10"
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value)}
              disabled={isSubmitting}
              required
            />
            <span className={styles.hintText}>
              Used for minimal job level qualifications and role matching.
            </span>
          </div>

          {/* Footer Actions */}
          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Adding User..." : "Add User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
