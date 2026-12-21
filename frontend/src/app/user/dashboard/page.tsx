"use client";

import { useState, useMemo, useEffect, useCallback, type KeyboardEvent, type AriaAttributes } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  LayoutGrid,
  List as ListIcon,
  Plus,
  Calendar,
  User,
  Users,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  FolderKanban,
} from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { useAuth } from "@/contexts/AuthContext";
import NewProjectModal, { NewProjectFormData } from "@/components/NewProjectModal";
import styles from "./dashboard.module.css";

interface DashboardProject {
  id: string;
  name: string;
  title: string;
  startDate: string;
  endDate: string;
  projectLeader: string;
  project_leader_uid?: string;
  role?: string;
  isDisabled?: boolean;
  isOverdue?: boolean;
}

const formatToIndonesianDate = (isoDateStr: string): string => {
  if (!isoDateStr) return "-";
  const months = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agt", "Sep", "Okt", "Nov", "Des"
  ];
  try {
    const parts = isoDateStr.split("-");
    if (parts.length === 3) {
      const day = parseInt(parts[2], 10);
      const monthIndex = parseInt(parts[1], 10) - 1;
      const year = parts[0];
      return `${day} ${months[monthIndex] || "Jan"} ${year}`;
    }
    const d = new Date(isoDateStr);
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return isoDateStr;
  }
};

const parseIndonesianDate = (dateStr: string) => {
  const months: { [key: string]: number } = {
    'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'Mei': 4, 'Jun': 5,
    'Jul': 6, 'Agt': 7, 'Sep': 8, 'Okt': 9, 'Nov': 10, 'Des': 11
  };
  const parts = dateStr.split(' ');
  if (parts.length !== 3) return 0;
  const day = parseInt(parts[0], 10);
  const month = months[parts[1]] || 0;
  const year = parseInt(parts[2], 10);
  return new Date(year, month, day).getTime();
};

type ViewMode = 'grid' | 'list';
type SortField = 'title' | 'projectLeader' | 'startDate' | 'endDate' | null;
type SortDirection = 'asc' | 'desc';

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);

  // Fetch assigned projects from backend
  const fetchProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get('/projects');
      const rawProjects = res.data?.data || [];
      const formatted: DashboardProject[] = rawProjects.map((p: any) => ({
        id: p.id,
        name: p.name,
        title: p.name,
        startDate: formatToIndonesianDate(p.start_date),
        endDate: formatToIndonesianDate(p.end_date),
        projectLeader: p.project_leader_name || 'Unassigned',
        project_leader_uid: p.project_leader_uid,
        role: p.role,
        isDisabled: !!p.is_disabled,
        isOverdue: !!p.isOverdue,
      }));
      setProjects(formatted);
    } catch (err: any) {
      console.error('Failed to load projects:', err);
      setError(err.response?.data?.message || 'Failed to load projects. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Handle Project Creation via backend API
  const handleCreateProject = async (formData: NewProjectFormData) => {
    try {
      const res = await api.post('/projects', {
        name: formData.name,
        start_date: formData.start_date,
        end_date: formData.end_date,
        project_leader_uid: formData.project_leader_uid,
      });
      toast.success(res.data?.message || 'Project created successfully!');
      setIsNewProjectModalOpen(false);
      await fetchProjects();
    } catch (err: any) {
      console.error('Failed to create project:', err);
      toast.error(err.response?.data?.message || 'Failed to create project.');
    }
  };

  // Redirect to project dashboard
  const handleProjectClick = (projectId: string) => {
    router.push(`/user/dashboard/project/${projectId}`);
  };

  // Handle sorting logic
  // Sortable headers work from the keyboard too: Tab to a header, then Enter or Space.
  const sortableProps = (field: SortField) => ({
    onClick: () => handleSort(field),
    onKeyDown: (e: KeyboardEvent<HTMLTableCellElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleSort(field);
      }
    },
    tabIndex: 0,
    'aria-sort': (sortField === field
      ? sortDirection === 'asc' ? 'ascending' : 'descending'
      : 'none') as AriaAttributes['aria-sort'],
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Render Sort Icon helper
  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown size={13} className={styles.sortIconInactive} />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={13} className={styles.sortIconActive} />
    ) : (
      <ArrowDown size={13} className={styles.sortIconActive} />
    );
  };

  // Filter projects by search query
  const filteredProjects = useMemo(() => {
    return projects.filter((project) =>
      project.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [projects, searchQuery]);

  // Sort Projects
  const sortedProjects = useMemo(() => {
    return [...filteredProjects].sort((a, b) => {
      // Disabled projects are view-only, so they sink to the bottom regardless
      // of the active sort. They stay listed: members keep their read access.
      if (!!a.isDisabled !== !!b.isDisabled) return a.isDisabled ? 1 : -1;

      if (!sortField) return 0;

      if (sortField === 'startDate' || sortField === 'endDate') {
        const aTime = parseIndonesianDate(a[sortField]);
        const bTime = parseIndonesianDate(b[sortField]);
        return sortDirection === 'asc' ? aTime - bTime : bTime - aTime;
      }

      const aValue = a[sortField] || '';
      const bValue = b[sortField] || '';
      return sortDirection === 'asc'
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    });
  }, [filteredProjects, sortField, sortDirection]);

  return (
    <div className={styles.container}>
      <h1 className={styles.pageTitle}>Projects</h1>

      {/* Toolbar: Search bar */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <div className={styles.searchBox}>
            <Search size={18} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search for a project"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>
        </div>

        {/* Toolbar: Toggle Grid/List */}
        <div className={styles.toolbarRight}>
          <div className={styles.viewToggles}>
            <button
              className={`${styles.toggleBtn} ${viewMode === 'grid' ? styles.activeToggle : ''}`}
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
            >
              <LayoutGrid size={18} />
            </button>
            <button
              className={`${styles.toggleBtn} ${viewMode === 'list' ? styles.activeToggle : ''}`}
              onClick={() => setViewMode('list')}
              aria-label="List view"
            >
              <ListIcon size={18} />
            </button>
          </div>

          {/* Admin Panel Button */}
          {user?.is_admin && (
            <Link
              href="/user/admin-panel"
              className={styles.adminPanelBtn}
              title="User Management & Admin Panel"
            >
              <Users size={16} />
              <span>Admin Panel</span>
            </Link>
          )}

          {/* New Project Button (Admin Only) */}
          {user?.is_admin && (
            <button
              type="button"
              className={styles.newProjectBtn}
              onClick={() => setIsNewProjectModalOpen(true)}
            >
              <Plus size={18} />
              <span>New project</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <span className={styles.loadingText}>Loading your projects...</span>
        </div>
      ) : error ? (
        <div className={styles.errorContainer}>
          <span className={styles.errorText}>{error}</span>
          <button type="button" className={styles.retryBtn} onClick={fetchProjects}>
            Try Again
          </button>
        </div>
      ) : sortedProjects.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIconWrapper}>
            <FolderKanban size={28} />
          </div>
          <h3 className={styles.emptyTitle}>
            {searchQuery ? "No matching projects" : "No projects assigned"}
          </h3>
          <p className={styles.emptySubtitle}>
            {searchQuery
              ? `No projects found matching "${searchQuery}". Try adjusting your search term.`
              : user?.is_admin
                ? "No projects created yet. Create a new project to get started."
                : "You are not assigned to any projects yet. Contact an administrator to get assigned."}
          </p>
          {!searchQuery && user?.is_admin && (
            <button
              type="button"
              className={styles.emptyActionBtn}
              onClick={() => setIsNewProjectModalOpen(true)}
            >
              <Plus size={16} />
              <span>Create Project</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className={styles.gridView}>
          {/* Project card (Grid) */}
          {sortedProjects.map((project) => (
            <div
              key={project.id}
              className={styles.gridCard}
              onClick={() => handleProjectClick(project.id)}
            >
              <h2 className={styles.cardTitle}>
                {project.title}
                {project.isDisabled ? (
                  <span className={styles.stateBadgeDisabled}>Disabled</span>
                ) : project.isOverdue ? (
                  <span className={styles.stateBadgeOverdue}>Overdue</span>
                ) : null}
              </h2>
              <div className={styles.cardMeta}>
                <Calendar size={16} className={styles.metaIcon} />
                <span>{project.startDate} - {project.endDate}</span>
              </div>
              <div className={styles.cardBottom}>
                <div className={styles.cardLeader}>
                  <div className={styles.leaderAvatar}>
                    <User size={14} />
                  </div>
                  <div className={styles.leaderInfo}>
                    <span className={styles.leaderLabel}>LEADER</span>
                    <span className={styles.leaderName}>{project.projectLeader}</span>
                  </div>
                </div>

                <div className={styles.viewDetailsBtn}>
                  <span>View Project</span>
                  <ArrowRight size={13} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.listView}>
          {/* Display List View */}
          <div className={styles.listHeader}>
            {/* Interactive Headers */}
            <div
              className={`${styles.colTitle} ${styles.sortableHeader}`}
              {...sortableProps('title')}
              title="Sort by Project Name"
            >
              <span>PROJECT</span>
              {renderSortIcon('title')}
            </div>
            <div
              className={`${styles.colLeader} ${styles.sortableHeader}`}
              {...sortableProps('projectLeader')}
              title="Sort by Project Leader"
            >
              <span>PROJECT LEADER</span>
              {renderSortIcon('projectLeader')}
            </div>
            <div
              className={`${styles.colDate} ${styles.sortableHeader}`}
              {...sortableProps('startDate')}
              title="Sort by Start Date"
            >
              <span>START DATE</span>
              {renderSortIcon('startDate')}
            </div>
            <div
              className={`${styles.colDate} ${styles.sortableHeader}`}
              {...sortableProps('endDate')}
              title="Sort by End Date"
            >
              <span>END DATE</span>
              {renderSortIcon('endDate')}
            </div>
            <div className={styles.colAction}>
              <span>QUICK ACTIONS</span>
            </div>
          </div>
          {/* Project card (List view) */}
          {sortedProjects.map((project) => (
            <div
              key={project.id}
              className={styles.listItem}
              onClick={() => handleProjectClick(project.id)}
            >
              <div className={styles.colTitle}>
                <span className={styles.itemTitle}>{project.title}</span>
                {project.isDisabled ? (
                  <span className={styles.stateBadgeDisabled}>Disabled</span>
                ) : project.isOverdue ? (
                  <span className={styles.stateBadgeOverdue}>Overdue</span>
                ) : null}
              </div>
              <div className={styles.colLeader}>
                <div className={styles.listLeaderInfo}>
                  <div className={styles.leaderAvatarSmall}>
                    <User size={12} />
                  </div>
                  <span>{project.projectLeader}</span>
                </div>
              </div>
              <div className={styles.colDate}>
                <span>{project.startDate}</span>
              </div>
              <div className={styles.colDate}>
                <span>{project.endDate}</span>
              </div>
              <div className={styles.colAction}>
                <div className={styles.viewDetailsBtn}>
                  <span>View Project</span>
                  <ArrowRight size={13} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create New Project Modal */}
      <NewProjectModal
        isOpen={isNewProjectModalOpen}
        onClose={() => setIsNewProjectModalOpen(false)}
        onSubmit={handleCreateProject}
      />
    </div>
  );
}
