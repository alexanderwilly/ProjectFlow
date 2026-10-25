"use client";

import React, { useState, useEffect, useCallback, useMemo, type KeyboardEvent, type AriaAttributes } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  Search,
  Plus,
  ArrowLeft,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Award,
  Mail,
  UserX,
  Clock,
  AlertCircle,
  Upload,
  Download,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import AddUserModal, { AddUserFormData } from "@/components/AddUserModal";
import BulkUploadUsersModal from "@/components/BulkUploadUsersModal";
import EditUserModal, { EditableUser } from "@/components/EditUserModal";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import styles from "./admin-panel.module.css";

export type WorkloadLevel = "low" | "moderate" | "high";

export interface UserOverallWorkload {
  userId: string;
  totalTasks: number;
  completedTasks: number;
  openedTasks: number;
  totalEstimatedHours: number;
  completedHours: number;
  remainingHours: number;
  progressPercentage: number;
  workloadLevel: WorkloadLevel;
  workloadLabel: string;
}

export interface AdminUserWithWorkload {
  id: string;
  full_name: string;
  email: string;
  skill_level: number;
  is_admin?: boolean;
  workload: UserOverallWorkload;
}

type SortField =
  | "full_name"
  | "email"
  | "skill_level"
  | "workload_level"
  | "remaining_hours"
  | null;
type SortDirection = "asc" | "desc";

export default function AdminPanelPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();

  const [users, setUsers] = useState<AdminUserWithWorkload[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("full_name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const currentUserId = user?.id;
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [editingUser, setEditingUser] = useState<EditableUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUserWithWorkload | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Route guard: if authenticated user is not an admin, redirect to forbidden
  useEffect(() => {
    if (!isAuthLoading && user && !user.is_admin) {
      router.replace("/user/forbidden");
    }
  }, [isAuthLoading, user, router]);

  // Fetch users and calculated workload from backend API
  const fetchUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get("/users");
      const list = res.data?.data || [];
      setUsers(list);
    } catch (err: any) {
      console.error("Failed to load users:", err);
      setError(
        err.response?.data?.message ||
        "Failed to load user directory. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle Add User
  const handleAddUser = async (formData: AddUserFormData) => {
    try {
      await api.post("/users", formData);
      toast.success(`User "${formData.full_name}" added successfully!`);
      await fetchUsers();
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        "Failed to create user. Please try again.";
      toast.error(msg);
      throw err;
    }
  };

  const handleDownloadTemplate = async () => {
    if (isDownloadingTemplate) return;
    setIsDownloadingTemplate(true);
    try {
      const res = await api.get("/users/template-url");
      const url = res.data?.data?.url;
      if (!url) throw new Error("No download link was returned.");
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err: unknown) {
      const apiMessage = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message;
      toast.error(apiMessage || (err as Error)?.message || "Failed to download the template.");
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deletingUser || isDeleting) return;
    setIsDeleting(true);
    try {
      await api.delete(`/users/${deletingUser.id}`);
      toast.success(`User "${deletingUser.full_name}" deleted successfully!`);
      setDeletingUser(null);
      await fetchUsers();
    } catch (err: unknown) {
      const apiMessage = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message;
      toast.error(apiMessage || (err as Error)?.message || "Failed to delete user.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle Sorting
  // Sortable headers work from the keyboard too: Tab to a header, then Enter or Space.
  const sortableProps = (field: SortField) => ({
    onClick: () => handleSort(field),
    onKeyDown: (e: KeyboardEvent<HTMLTableCellElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSort(field);
      }
    },
    tabIndex: 0,
    "aria-sort": (sortField === field
      ? sortDirection === "asc" ? "ascending" : "descending"
      : "none") as AriaAttributes["aria-sort"],
  });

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
  const getWorkloadPillClass = (level?: WorkloadLevel) => {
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
    let result = users.filter((u) => {
      if (!q) return true;
      const fullName = (u.full_name || "").toLowerCase();
      const email = (u.email || "").toLowerCase();
      const id = (u.id || "").toLowerCase();
      const skillLevelStr = String(u.skill_level || "");
      const workloadLabel = (u.workload?.workloadLabel || "").toLowerCase();
      const workloadLevel = (u.workload?.workloadLevel || "").toLowerCase();
      const remHours = u.workload?.remainingHours ?? 0;

      return (
        fullName.includes(q) ||
        email.includes(q) ||
        id.includes(q) ||
        skillLevelStr.includes(q) ||
        workloadLabel.includes(q) ||
        workloadLevel.includes(q) ||
        `${remHours}h`.includes(q) ||
        `${remHours} hrs`.includes(q)
      );
    });

    if (sortField) {
      result = [...result].sort((a, b) => {
        // Workload level rank sort
        if (sortField === "workload_level") {
          const rank: Record<WorkloadLevel, number> = {
            low: 1,
            moderate: 2,
            high: 3,
          };
          const aRank = rank[a.workload?.workloadLevel || "low"] || 0;
          const bRank = rank[b.workload?.workloadLevel || "low"] || 0;
          return sortDirection === "asc" ? aRank - bRank : bRank - aRank;
        }

        // Remaining hours sort
        if (sortField === "remaining_hours") {
          const aHours = a.workload?.remainingHours ?? 0;
          const bHours = b.workload?.remainingHours ?? 0;
          return sortDirection === "asc" ? aHours - bHours : bHours - aHours;
        }

        const aVal = a[sortField];
        const bVal = b[sortField];

        if (typeof aVal === "string" && typeof bVal === "string") {
          return sortDirection === "asc"
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }

        return sortDirection === "asc"
          ? (Number(aVal) || 0) - (Number(bVal) || 0)
          : (Number(bVal) || 0) - (Number(aVal) || 0);
      });
    }

    return result;
  }, [users, searchQuery, sortField, sortDirection]);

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
            {users.length} Users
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
            className={styles.secondaryBtn}
            onClick={handleDownloadTemplate}
            disabled={isDownloadingTemplate}
            title="Download the bulk-upload spreadsheet template"
          >
            <Download size={16} />
            <span>{isDownloadingTemplate ? "Preparing..." : "Download Template"}</span>
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setIsBulkUploadOpen(true)}
            title="Import users from a filled-in template"
          >
            <Upload size={16} />
            <span>Bulk Upload</span>
          </button>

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
              {/* Full Name Column */}
              <th
                className={`${styles.th} ${styles.sortableHeader}`}
                {...sortableProps("full_name")}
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
                {...sortableProps("email")}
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
                {...sortableProps("skill_level")}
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
                {...sortableProps("workload_level")}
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
                {...sortableProps("remaining_hours")}
                title="Sort by Allocated Tasks Remaining Hours"
              >
                <div className={styles.sortContent}>
                  <span>Remaining Hours</span>
                  {renderSortIcon("remaining_hours")}
                </div>
              </th>

              {/* Actions */}
              <th className={styles.th} style={{ width: "150px", textAlign: "right" }}>
                <span>Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className={styles.tableBody}>
            {isLoading ? (
              /* Loading Buffer State */
              <tr>
                <td colSpan={6}>
                  <div className={styles.loadingContainer}>
                    <div className={styles.loadingSpinner} />
                    <p className={styles.loadingText}>
                      Loading user directory and calculating workload...
                    </p>
                  </div>
                </td>
              </tr>
            ) : error ? (
              /* Error State */
              <tr>
                <td colSpan={6}>
                  <div className={styles.errorContainer}>
                    <AlertCircle size={32} color="#dc2626" />
                    <p className={styles.errorText}>{error}</p>
                    <button
                      type="button"
                      className={styles.retryBtn}
                      onClick={fetchUsers}
                    >
                      Retry
                    </button>
                  </div>
                </td>
              </tr>
            ) : filteredAndSortedUsers.length === 0 ? (
              /* Empty State */
              <tr>
                <td colSpan={6}>
                  <div className={styles.emptyState}>
                    <UserX size={36} className={styles.emptyIcon} />
                    <p className={styles.emptyTitle}>No users found</p>
                    <p className={styles.emptySubtext}>
                      {searchQuery
                        ? `No users matched "${searchQuery}". Try a different search term.`
                        : "No users exist in the directory yet. Click Add User to register the first account."}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredAndSortedUsers.map((user) => {
                const initials = (user.full_name || "User")
                  .split(" ")
                  .filter(Boolean)
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase() || "U";

                const workload = user.workload || {
                  totalTasks: 0,
                  remainingHours: 0,
                  workloadLevel: "low",
                  workloadLabel: "Low Load",
                };

                // Administrators are peers: you may edit yourself, but never
                // another admin, and no admin account can be deleted here.
                // The API enforces both — these just stop a doomed click.
                const isSelf = user.id === currentUserId;
                const canEdit = isSelf || !user.is_admin;
                const canDelete = !isSelf && !user.is_admin;

                return (
                  <tr key={user.id}>
                    {/* Full Name with Avatar */}
                    <td className={styles.td}>
                      <div className={styles.userCell}>
                        <div className={styles.userAvatar}>{initials}</div>
                        <span className={styles.userName}>
                          {user.full_name}
                        </span>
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
                      <div
                        className={`${styles.workloadPill} ${getWorkloadPillClass(
                          workload.workloadLevel
                        )}`}
                      >
                        <span className={styles.statusDot} />
                        <span>{workload.workloadLabel}</span>
                      </div>
                    </td>

                    {/* Allocated Tasks Remaining Hours */}
                    <td className={styles.td}>
                      <div className={styles.hoursCell}>
                        <span className={styles.hoursBadge}>
                          <Clock size={13} className={styles.clockIcon} />
                          <span>{workload.remainingHours} hrs</span>
                        </span>
                        <span className={styles.hoursSubtext}>
                          {workload.totalTasks}{" "}
                          {workload.totalTasks === 1 ? "task" : "tasks"}
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className={styles.td} style={{ textAlign: "right" }}>
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          className={styles.rowEditBtn}
                          onClick={() =>
                            setEditingUser({
                              id: user.id,
                              full_name: user.full_name,
                              email: user.email,
                              skill_level: user.skill_level,
                              is_admin: user.is_admin,
                            })
                          }
                          disabled={!canEdit}
                          title={
                            canEdit
                              ? isSelf
                                ? "Edit your own account"
                                : "Edit this user"
                              : "Administrators can only edit their own account"
                          }
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          className={styles.rowDeleteBtn}
                          onClick={() => setDeletingUser(user)}
                          disabled={!canDelete}
                          title={
                            isSelf
                              ? "You cannot delete your own account"
                              : user.is_admin
                              ? "Administrator accounts cannot be deleted here"
                              : "Delete this user"
                          }
                        >
                          <Trash2 size={13} />
                        </button>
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

      {/* Bulk Upload Modal */}
      <BulkUploadUsersModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        onImported={fetchUsers}
      />

      {/* Edit User Modal */}
      <EditUserModal
        isOpen={!!editingUser}
        onClose={() => setEditingUser(null)}
        user={editingUser}
        isSelf={!!editingUser && editingUser.id === currentUserId}
        onSuccess={fetchUsers}
      />

      {/* Delete confirmation. The API refuses the delete while the user still
          holds live work, and surfaces exactly what is in the way. */}
      <ConfirmDeleteModal
        isOpen={!!deletingUser}
        onClose={() => setDeletingUser(null)}
        onConfirm={handleDeleteUser}
        title="Delete User"
        itemType="user"
        itemCode={deletingUser?.email || ""}
        itemName={deletingUser?.full_name || ""}
        confirmBtnText="Delete User"
        isDeleting={isDeleting}
      />
    </div>
  );
}
