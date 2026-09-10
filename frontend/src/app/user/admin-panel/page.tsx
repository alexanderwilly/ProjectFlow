"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  ArrowLeft,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Award,
  Mail,
  Users,
  UserX,
  Clock,
} from "lucide-react";
import usersData from "@/db/users.json";
import AddUserModal, { AddUserFormData } from "@/components/AddUserModal";
import {
  getUserOverallWorkload,
  UserOverallWorkload,
  WorkloadLevel,
} from "@/lib/data/team";
import styles from "./admin-panel.module.css";

interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  skill_level: number;
}

interface AdminUserWithWorkload extends AdminUser {
  workload: UserOverallWorkload;
}

type SortField =
  | "id"
  | "full_name"
  | "email"
  | "skill_level"
  | "workload_level"
  | "remaining_hours"
  | null;
type SortDirection = "asc" | "desc";

export default function AdminPanelPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("id");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [customUsers, setCustomUsers] = useState<AdminUser[]>([]);

  // Base users from users.json
  const initialUsers: AdminUser[] = useMemo(() => {
    return usersData as AdminUser[];
  }, []);

  // Combined users list with calculated workload
  const allUsers: AdminUserWithWorkload[] = useMemo(() => {
    const rawList = [...initialUsers, ...customUsers];
    return rawList.map((user) => {
      const workload = getUserOverallWorkload(user.id);
      return {
        ...user,
        workload,
      };
    });
  }, [initialUsers, customUsers]);

  // Handle Add User
  const handleAddUser = (formData: AddUserFormData) => {
    // Generate next sequential user ID (e.g. u9, u10)
    const existingNumIds = allUsers
      .map((u) => parseInt(u.id.replace(/\D/g, ""), 10))
      .filter((n) => !isNaN(n));
    const nextNum = existingNumIds.length > 0 ? Math.max(...existingNumIds) + 1 : allUsers.length + 1;
    const nextId = `u${nextNum}`;

    const newUser: AdminUser = {
      id: nextId,
      full_name: formData.full_name,
      email: formData.email,
      skill_level: formData.skill_level,
    };

    setCustomUsers((prev) => [...prev, newUser]);
  };

  // Handle Sorting
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Render Sort Icon
  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown size={13} className={styles.sortIconInactive} />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp size={13} className={styles.sortIconActive} />
    ) : (
      <ArrowDown size={13} className={styles.sortIconActive} />
    );
  };

  // Helper for Workload Pill styling
  const getWorkloadPillClass = (level: WorkloadLevel) => {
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

  // Filtered and Sorted Users
  const filteredAndSortedUsers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let result = allUsers.filter((u) => {
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        String(u.skill_level).includes(q) ||
        u.workload.workloadLabel.toLowerCase().includes(q) ||
        u.workload.workloadLevel.toLowerCase().includes(q) ||
        `${u.workload.remainingHours}h`.toLowerCase().includes(q) ||
        `${u.workload.remainingHours} hrs`.toLowerCase().includes(q)
      );
    });

    if (sortField) {
      result = [...result].sort((a, b) => {
        // Custom numeric ID sort if field is 'id' (e.g. u1, u2, u10)
        if (sortField === "id") {
          const aNum = parseInt(a.id.replace(/\D/g, ""), 10) || 0;
          const bNum = parseInt(b.id.replace(/\D/g, ""), 10) || 0;
          return sortDirection === "asc" ? aNum - bNum : bNum - aNum;
        }

        // Workload level rank sort
        if (sortField === "workload_level") {
          const rank: Record<WorkloadLevel, number> = {
            low: 1,
            moderate: 2,
            high: 3,
          };
          const aRank = rank[a.workload.workloadLevel] || 0;
          const bRank = rank[b.workload.workloadLevel] || 0;
          return sortDirection === "asc" ? aRank - bRank : bRank - aRank;
        }

        // Remaining hours sort
        if (sortField === "remaining_hours") {
          const aHours = a.workload.remainingHours;
          const bHours = b.workload.remainingHours;
          return sortDirection === "asc" ? aHours - bHours : bHours - aHours;
        }

        let aVal: string | number = a[sortField];
        let bVal: string | number = b[sortField];

        if (typeof aVal === "string" && typeof bVal === "string") {
          return sortDirection === "asc"
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }

        return sortDirection === "asc"
          ? (aVal as number) - (bVal as number)
          : (bVal as number) - (aVal as number);
      });
    }

    return result;
  }, [allUsers, searchQuery, sortField, sortDirection]);

  return (
    <div className={styles.container}>
      {/* Back to Dashboard Navigation */}
      <Link href="/user/dashboard" className={styles.backLink}>
        <ArrowLeft size={16} />
        <span>Back to Dashboard</span>
      </Link>

      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.pageTitle}>Admin Panel</h1>
          <span className={styles.countPill}>
            {allUsers.length} Users
          </span>
        </div>
        <p className={styles.pageSubtitle}>
          Manage platform user directory, email accounts, and skill level qualifications.
        </p>
      </div>

      {/* Toolbar (Search on Left, Add User on Right) */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <div className={styles.searchBox}>
            <Search size={17} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>
        </div>

        <div className={styles.toolbarRight}>
          <button
            type="button"
            className={styles.addUserBtn}
            onClick={() => setIsAddUserModalOpen(true)}
          >
            <Plus size={17} />
            <span>Add User</span>
          </button>
        </div>
      </div>

      {/* User Directory Table Card */}
      <div className={styles.tableCard}>
        <table className={styles.table}>
          <thead className={styles.tableHeader}>
            <tr>
              {/* ID Column */}
              <th
                className={`${styles.th} ${styles.sortableHeader}`}
                style={{ width: "90px" }}
                onClick={() => handleSort("id")}
                title="Sort by ID"
              >
                <div className={styles.sortContent}>
                  <span>ID</span>
                  {renderSortIcon("id")}
                </div>
              </th>

              {/* Full Name Column */}
              <th
                className={`${styles.th} ${styles.sortableHeader}`}
                onClick={() => handleSort("full_name")}
                title="Sort by Full Name"
              >
                <div className={styles.sortContent}>
                  <span>Full Name</span>
                  {renderSortIcon("full_name")}
                </div>
              </th>

              {/* Email Column */}
              <th
                className={`${styles.th} ${styles.sortableHeader}`}
                onClick={() => handleSort("email")}
                title="Sort by Email"
              >
                <div className={styles.sortContent}>
                  <span>Email Address</span>
                  {renderSortIcon("email")}
                </div>
              </th>

              {/* Skill Level Column */}
              <th
                className={`${styles.th} ${styles.sortableHeader}`}
                style={{ width: "130px" }}
                onClick={() => handleSort("skill_level")}
                title="Sort by Skill Level"
              >
                <div className={styles.sortContent}>
                  <span>Skill Level</span>
                  {renderSortIcon("skill_level")}
                </div>
              </th>

              {/* Workload Classification Column */}
              <th
                className={`${styles.th} ${styles.sortableHeader}`}
                style={{ width: "170px" }}
                onClick={() => handleSort("workload_level")}
                title="Sort by Workload Classification"
              >
                <div className={styles.sortContent}>
                  <span>Workload</span>
                  {renderSortIcon("workload_level")}
                </div>
              </th>

              {/* Allocated Tasks Remaining Hours Column */}
              <th
                className={`${styles.th} ${styles.sortableHeader}`}
                style={{ width: "190px" }}
                onClick={() => handleSort("remaining_hours")}
                title="Sort by Allocated Tasks Remaining Hours"
              >
                <div className={styles.sortContent}>
                  <span>Remaining Hours</span>
                  {renderSortIcon("remaining_hours")}
                </div>
              </th>
            </tr>
          </thead>
          <tbody className={styles.tableBody}>
            {filteredAndSortedUsers.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className={styles.emptyState}>
                    <UserX size={36} className={styles.emptyIcon} />
                    <p className={styles.emptyTitle}>No users found</p>
                    <p className={styles.emptySubtext}>
                      Try adjusting your search query or add a new user to the directory.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredAndSortedUsers.map((user) => {
                const initials = user.full_name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();

                return (
                  <tr key={user.id}>
                    {/* User ID */}
                    <td className={styles.td}>
                      <span className={styles.idBadge}>{user.id}</span>
                    </td>

                    {/* Full Name with Avatar */}
                    <td className={styles.td}>
                      <div className={styles.userCell}>
                        <div className={styles.userAvatar}>
                          {initials}
                        </div>
                        <span className={styles.userName}>{user.full_name}</span>
                      </div>
                    </td>

                    {/* Email */}
                    <td className={styles.td}>
                      <div className={styles.emailCell}>
                        <Mail size={14} color="#94a3b8" />
                        <span>{user.email}</span>
                      </div>
                    </td>

                    {/* Skill Level */}
                    <td className={styles.td}>
                      <span className={styles.levelBadge}>
                        <Award size={13} className={styles.levelIcon} />
                        Level {user.skill_level}
                      </span>
                    </td>

                    {/* Workload Classification */}
                    <td className={styles.td}>
                      <div className={`${styles.workloadPill} ${getWorkloadPillClass(user.workload.workloadLevel)}`}>
                        <span className={styles.statusDot} />
                        <span>{user.workload.workloadLabel}</span>
                      </div>
                    </td>

                    {/* Allocated Tasks Remaining Hours */}
                    <td className={styles.td}>
                      <div className={styles.hoursCell}>
                        <span className={styles.hoursBadge}>
                          <Clock size={13} className={styles.clockIcon} />
                          <span>{user.workload.remainingHours} hrs</span>
                        </span>
                        <span className={styles.hoursSubtext}>
                          {user.workload.totalTasks} {user.workload.totalTasks === 1 ? "task" : "tasks"}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      <AddUserModal
        isOpen={isAddUserModalOpen}
        onClose={() => setIsAddUserModalOpen(false)}
        onSubmit={handleAddUser}
      />
    </div>
  );
}

