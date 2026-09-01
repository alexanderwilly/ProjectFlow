"use client";

import React from "react";
import { useParams } from "next/navigation";
import { ClipboardCheck } from "lucide-react";
import projectsData from "@/db/projects.json";
import styles from "./validations.module.css";

export default function ValidationListPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  const project = projectsData.find((p) => p.id === projectId);
  const projectName = project ? project.name : `Project ${projectId}`;

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <ClipboardCheck size={26} color="#0d6efd" />
            <span>Validation List</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Validation workspace for <strong>{projectName}</strong>
          </p>
        </div>
      </div>

      {/* Placeholder: here is page for validations */}
      <div className={styles.placeholderContainer}>
        <div className={styles.placeholderCard}>
          <ClipboardCheck size={48} className={styles.placeholderIcon} />
          <h3 className={styles.placeholderTitle}>Validation List</h3>
          <p className={styles.placeholderSubtitle}>
            {/* here is page for validations */}
            Here is the page for validations. This section is currently under development.
          </p>
        </div>
      </div>
    </div>
  );
}
