"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Users,
  Search,
  AlertCircle,
} from "lucide-react";
import { api } from "@/app/api/axios";
import { useAuth } from "@/contexts/AuthContext";
import { TeamMemberWorkload } from "@/lib/data/team";
import InviteMemberModal from "@/components/InviteMemberModal";
import { useProjectLock } from "@/contexts/ProjectLockContext";
import { lockTooltip, resolveLockReason } from "@/lib/locks";
import styles from "./team.module.css";

interface ProjectTeamData {
  project: {
    id: string;
    name: string;
    isProjectLeader: boolean;
  };
  teamMembers: TeamMemberWorkload[];
}

export default function TeamWorkloadPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const projectId = (params?.project_id as string) || "";

  // Data states
  const [data, setData] = useState<ProjectTeamData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  // Fetch project team from database
  const fetchTeamData = useCallback(async () => {
    if (!projectId) return;

    try {
      setIsLoading(true);
      setError(null);

      const res = await api.get(`/projects/${projectId}/team`);
      setData(res.data?.data || null);
    } catch (err: any) {
      console.error("Failed to load project team data:", err);
      if (err.response?.status === 403 || err.response?.status === 404) {
        router.replace("/user/forbidden");
        return;
      }
      setError(err.response?.data?.message || "Failed to load team data.");
    } finally {
      setIsLoading(false);
    }
  }, [projectId, router]);

  useEffect(() => {
    fetchTeamData();
  }, [fetchTeamData]);

  // Derived values
  const project = data?.project;
  const projectName = project ? project.name : `Project ${projectId}`;
  const isProjectLeader = !user?.is_admin && !!project?.isProjectLeader;

  // Inviting changes project membership, so it follows the project lock.
  const lock = useProjectLock();
  const inviteLockReason = resolveLockReason(lock);
  const teamMembers = useMemo(() => data?.teamMembers || [], [data]);

  // Enrolled user IDs to filter out from invite modal
  const enrolledUserIds = useMemo(() => {
    return teamMembers.map((m) => m.id);
  }, [teamMembers]);

  // Filter team members based on search
  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return teamMembers;
    const q = searchQuery.toLowerCase();
    return teamMembers.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.workloadLabel.toLowerCase().includes(q)
    );
  }, [teamMembers, searchQuery]);

  // Render progress bar with color dependent on workload
  const getProgressBarClass = (level: string) => {
    switch (level) {
      case "low":
        return styles.progressBarLow;
      case "moderate":
        return styles.progressBarModerate;
      case "high":
        return styles.progressBarHigh;
      default:
        return styles.progressBarLow;
    }
  };

  const getWorkloadPillClass = (level: string) => {
    switch (level) {
      case "low":
        return styles.workloadPillLow;
      case "moderate":
        return styles.workloadPillModerate;
      case "high":
        return styles.workloadPillHigh;
      default:
        return styles.workloadPillLow;
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading team & workload data...</p>
          <p className={styles.loadingSubtext}>Fetching project members and task progress from database</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !data) {
    return (
      <div className={styles.container}>
        <div className={styles.errorContainer}>
          <p className={styles.errorText}>{error || "Team data could not be loaded."}</p>
          <button type="button" className={styles.retryBtn} onClick={fetchTeamData}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <Users size={26} color="#0d6efd" />
            <span>Team & Workload</span>
            <span className={styles.countBadge}>{teamMembers.length} Members</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Overview of assigned team members, capacity, and active task workloads in <strong>{projectName}</strong>
          </p>
        </div>
      </div>

      {/* Top Controls Bar: Search & Invite Action */}
      <div className={styles.controlsBar}>
        <div className={styles.searchWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search team member by name or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Invite Button (Visible only to Project Leader) */}
        {isProjectLeader && (
          <button
            type="button"
            className={`${styles.inviteBtn} ${inviteLockReason ? "lockedAction" : ""}`}
            disabled={!!inviteLockReason}
            title={inviteLockReason ? lockTooltip(inviteLockReason) : "Invite a member to this project"}
            onClick={() => setIsInviteModalOpen(true)}
          >
            Invite
          </button>
        )}
      </div>

      {/* Team Cards Grid */}
      {filteredMembers.length === 0 ? (
        <div className={styles.emptyState}>
          <AlertCircle size={36} className={styles.emptyIcon} />
          <h3 className={styles.emptyTitle}>No Team Members Found</h3>
          <p className={styles.emptySubtitle}>
            {searchQuery
              ? "No team member matches your search query."
              : "No team members are currently enrolled in this project."}
          </p>
        </div>
      ) : (
        <div className={styles.cardsGrid}>
          {filteredMembers.map((member: TeamMemberWorkload) => {
            const initials = member.fullName
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("");

            return (
              <div key={member.id} className={styles.card}>
                {/* 1. Header Profile Row */}
                <div className={styles.cardHeader}>
                  <div className={styles.profileLeft}>
                    {/* Avatar */}
                    <div className={styles.avatar}>
                      {initials}
                    </div>

                    {/* Name & Role */}
                    <div className={styles.profileInfo}>
                      <h3 className={styles.memberName} title={member.fullName}>
                        {member.fullName}
                      </h3>
                      <span className={styles.memberRole}>{member.role}</span>
                    </div>
                  </div>

                  {/* Workload Status Pill on Top Right */}
                  <div className={`${styles.workloadPill} ${getWorkloadPillClass(member.workloadLevel)}`}>
                    <span className={styles.statusDot} />
                    <span>{member.workloadLabel}</span>
                  </div>
                </div>

                {/* 2. Progress Bar Section */}
                <div className={styles.progressSection}>
                  <div className={styles.progressBarTrack}>
                    <div
                      className={`${styles.progressBarFill} ${getProgressBarClass(member.workloadLevel)}`}
                      style={{ width: `${member.progressPercentage}%` }}
                    />
                  </div>

                  {/* Sub-labels under progress bar */}
                  <div className={styles.progressLabels}>
                    <span className={styles.hoursLabel}>
                      <strong>{member.completedHours}</strong>/{member.totalEstimatedHours}h
                    </span>
                    <span className={styles.percentageLabel}>
                      {member.progressPercentage}%
                    </span>
                  </div>
                </div>

                {/* 3. Bottom Statistics Row */}
                <div className={styles.cardStats}>
                  <div className={styles.statItem}>
                    <span className={styles.statValue}>{member.completedTasks}</span>
                    <span className={styles.statLabel}>Completed</span>
                  </div>

                  <div className={styles.statDivider} />

                  <div className={styles.statItem}>
                    <span className={styles.statValue}>{member.openedTasks}</span>
                    <span className={styles.statLabel}>Opened</span>
                  </div>

                  <div className={styles.statDivider} />

                  <div className={styles.statItem}>
                    <span className={`${styles.statValue} ${member.overduedTasks > 0 ? styles.statOverdue : ""}`}>
                      {member.overduedTasks}
                    </span>
                    <span className={styles.statLabel}>Overdued</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Invite Member Modal (Project Leader only) */}
      {isProjectLeader && (
        <InviteMemberModal
          isOpen={isInviteModalOpen}
          onClose={() => setIsInviteModalOpen(false)}
          projectId={projectId}
          projectName={projectName}
          enrolledUserIds={enrolledUserIds}
          onSuccess={fetchTeamData}
        />
      )}
    </div>
  );
}
