"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import styles from "./AddUserModal.module.css";

export interface AddUserFormData {
  full_name: string;
  email: string;
  skill_level: number;
}

interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: AddUserFormData) => void;
}

export default function AddUserModal({
  isOpen,
  onClose,
  onSubmit,
}: AddUserModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [skillLevel, setSkillLevel] = useState<number>(10);

  useEffect(() => {
    if (isOpen) {
      setFullName("");
      setEmail("");
      setSkillLevel(10);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      toast.error("Please enter user's Full Name.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid Email Address.");
      return;
    }

    if (isNaN(skillLevel) || skillLevel < 1 || skillLevel > 20) {
      toast.error("Skill level must be an integer between 1 and 20.");
      return;
    }

    const userData: AddUserFormData = {
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      skill_level: Math.round(skillLevel),
    };

    onSubmit(userData);
    toast.success(`User "${fullName.trim()}" added successfully!`);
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
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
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
              onChange={(e) => setSkillLevel(parseInt(e.target.value, 10))}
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
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
            >
              Add User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
