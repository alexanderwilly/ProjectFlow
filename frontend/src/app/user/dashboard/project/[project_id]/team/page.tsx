"use client";

import React, { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import {
  Users,
  Search,
  AlertCircle,
} from "lucide-react";
import projectsData from "@/db/projects.json";
import usersData from "@/db/users.json";
import currentUser from "@/db/current_user.json";
import { getProjectTeamWorkload, TeamMemberWorkload } from "@/lib/data/team";
import InviteMemberModal, { InviteMemberFormData } from "@/components/InviteMemberModal";
import styles from "./team.module.css";

export default function TeamWorkloadPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Get project info
  const project = projectsData.find((p) => p.id === projectId);
  const projectName = project ? project.name : `Project ${projectId}`;

  // Check if current user is Project Leader
  const isProjectLeader = useMemo(() => {
    if (!project || !currentUser) return false;
    return project.project_leader_uid === currentUser.id;
  }, [project]);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [customInvitedMembers, setCustomInvitedMembers] = useState<TeamMemberWorkload[]>([]);

  // Load baseline team workload data
  const baseMembers = useMemo(() => {
    if (!projectId) return [];
    return getProjectTeamWorkload(projectId);
  }, [projectId]);

  // Combine baseline and invited members
  const teamMembers = useMemo(() => {
    return [...baseMembers, ...customInvitedMembers];
  }, [baseMembers, customInvitedMembers]);

  // Enrolled user IDs to filter out from invite modal
  const enrolledUserIds = useMemo(() => {
    return teamMembers.map((m) => m.id);
  }, [teamMembers]);

  // Handle member invitation
  const handleInviteMember = (data: InviteMemberFormData) => {
    const user = usersData.find((u) => u.id === data.user_id);
    if (!user) return;

    const newMember: TeamMemberWorkload = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      skillLevel: user.skill_level || 0,
      role: data.role,
      isLeader: data.role === "Project Lead",
      dateJoined: "Today",
      totalTasks: 0,
      completedTasks: 0,
      openedTasks: 0,
      overduedTasks: 0,
      totalEstimatedHours: 0,
      completedHours: 0,
      remainingHours: 0,
      progressPercentage: 0,
      workloadLevel: "low",
      workloadLabel: "Low Load",
    };

    setCustomInvitedMembers((prev) => [...prev, newMember]);
  };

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
            className={styles.inviteBtn}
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
          projectName={projectName}
          enrolledUserIds={enrolledUserIds}
          onSubmit={handleInviteMember}
        />
      )}
    </div>
  );
}
