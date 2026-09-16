# Graph Report - ProjectFlow  (2026-09-16)

## Corpus Check
- 68 files · ~93,930 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 461 nodes · 625 edges · 34 communities (21 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `08f00c25`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- jobs.ts
- backend/package.json
- devDependencies
- compilerOptions
- [project_id]/page.tsx
- project_service.ts
- dependencies
- assignment/page.tsx
- team/page.tsx
- Next.js Build & Brand Assets
- dashboard/page.tsx
- tasks/page.tsx
- LeftNavigationBar.tsx
- graphify Agent Rules & Workflows
- Agent Development Guidelines
- ESLint Configuration
- admin-panel/page.tsx
- gantt.ts
- list/validations/page.tsx
- claims.ts
- route.ts
- axios.ts
- ProjectService
- AuthContext.tsx
- File Icon Asset
- Globe Icon Asset
- Login Graphic Asset
- Window Icon Asset

## God Nodes (most connected - your core abstractions)
1. `ProjectService` - 33 edges
2. `api` - 20 edges
3. `compilerOptions` - 16 edges
4. `ProjectEnrolledUser` - 13 edges
5. `EnrichedValidation` - 9 edges
6. `AuthService` - 7 edges
7. `useAuth()` - 7 edges
8. `include` - 7 edges
9. `EnrichedClaim` - 6 edges
10. `getProjectValidations()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `Vercel Platform Deployment` --references--> `Vercel Logo SVG`  [INFERRED]
  frontend/README.md → frontend/public/vercel.svg
- `ProjectFlow Overview` --conceptually_related_to--> `Frontend Next.js App Readme`  [INFERRED]
  README.md → frontend/README.md
- `LoginPage()` --calls--> `useAuth()`  [EXTRACTED]
  frontend/src/app/(auth)/sign-in/page.tsx → frontend/src/contexts/AuthContext.tsx
- `EnrichedDeliverableTask` --references--> `ProjectEnrolledUser`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/jobs/[job_id]/page.tsx → frontend/src/components/NewJobModal.tsx
- `JobDetailData` --references--> `ProjectEnrolledUser`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/jobs/[job_id]/page.tsx → frontend/src/components/NewJobModal.tsx

## Import Cycles
- None detected.

## Communities (34 total, 7 thin omitted)

### Community 0 - "jobs.ts"
Cohesion: 0.14
Nodes (19): calculateClaimedProgress(), calculateJobProgress(), calculateValidatedProgress(), Deliverable, EnrichedDeliverable, EnrichedJob, EnrichedTask, getEnrichedJobDetail() (+11 more)

### Community 1 - "backend/package.json"
Cohesion: 0.08
Nodes (24): author, description, devDependencies, tsx, @types/cookie-parser, @types/cors, @types/express, @types/node (+16 more)

### Community 2 - "devDependencies"
Cohesion: 0.05
Nodes (36): axios, babel-plugin-react-compiler, eslint, eslint-config-next, dependencies, axios, lucide-react, next (+28 more)

### Community 3 - "compilerOptions"
Cohesion: 0.07
Nodes (28): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+20 more)

### Community 4 - "[project_id]/page.tsx"
Cohesion: 0.15
Nodes (14): formatDateTime(), formatToIndonesianDate(), ProjectDashboardData, ProjectDashboardHeader, ProjectDashboardJobOverview, ProjectDashboardKPI, ProjectDashboardPage(), ProjectDashboardPendingValidation (+6 more)

### Community 5 - "project_service.ts"
Cohesion: 0.05
Nodes (37): CreateDeliverableInput, CreateJobInput, CreateProjectInput, CreateTaskInput, EnrichedDeliverableTask, EnrichedJobDeliverable, EnrichedProjectJob, JobDetailData (+29 more)

### Community 6 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, body-parser, cookie-parser, cors, dotenv, express, helmet, @supabase/supabase-js (+7 more)

### Community 7 - "assignment/page.tsx"
Cohesion: 0.39
Nodes (6): AssignmentLogPage(), formatDateTime(), TabType, AssignmentHistoryRecord, EnrichedAssignmentHistory, getProjectAssignmentHistory()

### Community 8 - "team/page.tsx"
Cohesion: 0.17
Nodes (12): ProjectTeamData, InviteMemberFormData, InviteMemberModal(), InviteMemberModalProps, User, getAllUsersOverallWorkload(), getProjectTeamWorkload(), getTaskCalendarDays() (+4 more)

### Community 9 - "Next.js Build & Brand Assets"
Cohesion: 0.25
Nodes (7): nextConfig, Next.js Logo SVG, Vercel Logo SVG, Frontend Next.js App Readme, Geist Font Optimization, Vercel Platform Deployment, ProjectFlow Overview

### Community 10 - "dashboard/page.tsx"
Cohesion: 0.23
Nodes (10): DashboardPage(), DashboardProject, formatToIndonesianDate(), parseIndonesianDate(), SortDirection, SortField, ViewMode, NewProjectFormData (+2 more)

### Community 11 - "tasks/page.tsx"
Cohesion: 0.20
Nodes (8): UserWorkspaceData, WorkspaceDeliverable, WorkspaceJob, WorkspaceSubtask, WorkspaceTask, SubmitClaimModal(), SubmitClaimModalProps, SubmitClaimTask

### Community 12 - "LeftNavigationBar.tsx"
Cohesion: 0.40
Nodes (3): LeftNavigationBar(), MenuItem, SubMenuItem

### Community 13 - "graphify Agent Rules & Workflows"
Cohesion: 0.67
Nodes (3): graphify Rules, Knowledge Graph Integration, graphify Workflow

### Community 16 - "admin-panel/page.tsx"
Cohesion: 0.22
Nodes (8): AdminUserWithWorkload, SortDirection, SortField, UserOverallWorkload, WorkloadLevel, AddUserFormData, AddUserModal(), AddUserModalProps

### Community 20 - "gantt.ts"
Cohesion: 0.21
Nodes (12): GanttChartPage(), PopoverState, DAY_NAMES_ID, formatISODate(), GanttDeliverableItem, GanttJobItem, GanttTaskItem, getProjectGanttData() (+4 more)

### Community 21 - "list/validations/page.tsx"
Cohesion: 0.17
Nodes (17): SortOrder, StatusTabType, ValidationListPage(), SortOrder, StatusTabType, ValidatorLogPage(), SortOrder, ValidateTaskModal() (+9 more)

### Community 23 - "claims.ts"
Cohesion: 0.23
Nodes (10): DailyWorkLogPage(), SortOrder, SortOrder, ClaimDetailsModal(), ClaimDetailsModalProps, Claim, EnrichedClaim, getEnrichedClaims() (+2 more)

### Community 24 - "route.ts"
Cohesion: 0.09
Nodes (16): supabaseClient, AuthenticatedRequest, authService, requireAuth(), app, authService, projectService, userService (+8 more)

### Community 25 - "axios.ts"
Cohesion: 0.08
Nodes (34): api, EnrichedDeliverableTask, EnrichedJobDeliverable, JobDetailData, JobDetailResponse, EnrichedJob, ProjectInfo, SortDirection (+26 more)

### Community 28 - "AuthContext.tsx"
Cohesion: 0.14
Nodes (13): LoginPage(), geistMono, geistSans, metadata, AuthGuard(), MenuItem, SubMenuItem, TopNavigationBar() (+5 more)

## Knowledge Gaps
- **208 isolated node(s):** `name`, `version`, `description`, `main`, `dev` (+203 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 245 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `api` connect `axios.ts` to `[project_id]/page.tsx`, `team/page.tsx`, `dashboard/page.tsx`, `tasks/page.tsx`, `admin-panel/page.tsx`, `list/validations/page.tsx`, `claims.ts`, `AuthContext.tsx`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Why does `ProjectService` connect `ProjectService` to `route.ts`, `project_service.ts`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **What connects `name`, `version`, `description` to the rest of the system?**
  _208 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `jobs.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1422924901185771 - nodes in this community are weakly interconnected._
- **Should `backend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.05405405405405406 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._