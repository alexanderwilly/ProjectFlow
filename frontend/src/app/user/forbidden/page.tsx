"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, Lock } from "lucide-react";
import styles from "./forbidden.module.css";

export default function ForbiddenPage() {
  return (
    <div className={styles.container}>
      <div className={styles.card}>
        {/* Warning Icon */}
        <div className={styles.iconWrapper}>
          <ShieldAlert size={42} strokeWidth={2.2} />
        </div>

        {/* Text Details */}
        <div className={styles.textGroup}>
          <div className={styles.badge403}>
            <Lock size={12} />
            <span>403 Forbidden</span>
          </div>
          <h1 className={styles.title}>Access Denied</h1>
          <p className={styles.subtitle}>
            You are not enrolled in this project and do not have permission to view its contents or workspace.
          </p>
        </div>

        {/* Single Back Button */}
        <div className={styles.actions}>
          <Link href="/user/dashboard" className={styles.btnPrimary}>
            <ArrowLeft size={16} />
            <span>Back</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
