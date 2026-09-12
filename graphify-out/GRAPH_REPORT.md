# Graph Report - ProjectFlow  (2026-09-12)

## Corpus Check
- 66 files · ~77,275 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 365 nodes · 509 edges · 30 communities (18 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ca99f5c4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [job_id]/page.tsx
- backend/package.json
- dependencies
- compilerOptions
- Frontend Build & Lint Tooling
- dependencies
- assignment/page.tsx
- workspace.ts
- Next.js Build & Brand Assets
- dashboard/page.tsx
- admin-panel/page.tsx
- LeftNavigationBar.tsx
- graphify Agent Rules & Workflows
- Agent Development Guidelines
- ESLint Configuration
- gantt.ts
- list/validations/page.tsx
- claims.ts
- route.ts
- team.ts
- File Icon Asset
- Globe Icon Asset
- Login Graphic Asset
- Window Icon Asset

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `EnrichedValidation` - 10 edges
3. `getProjectEnrolledUsers()` - 9 edges
4. `getProjectValidations()` - 8 edges
5. `AuthService` - 7 edges
6. `useAuth()` - 7 edges
7. `User` - 7 edges
8. `include` - 7 edges
9. `ProjectDashboardPage()` - 6 edges
10. `EnrichedClaim` - 6 edges

## Surprising Connections (you probably didn't know these)
- `Vercel Platform Deployment` --references--> `Vercel Logo SVG`  [INFERRED]
  frontend/README.md → frontend/public/vercel.svg
- `ProjectFlow Overview` --conceptually_related_to--> `Frontend Next.js App Readme`  [INFERRED]
  README.md → frontend/README.md
- `LoginPage()` --calls--> `useAuth()`  [EXTRACTED]
  frontend/src/app/(auth)/sign-in/page.tsx → frontend/src/contexts/AuthContext.tsx
- `JobListPage()` --calls--> `getEnrichedJobsByProject()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/jobs/page.tsx → frontend/src/lib/data/jobs.ts
- `ValidatorLogPage()` --calls--> `getProjectValidations()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/logs/validator/page.tsx → frontend/src/lib/data/validations.ts

## Import Cycles
- None detected.

## Communities (30 total, 6 thin omitted)

### Community 0 - "[job_id]/page.tsx"
Cohesion: 0.09
Nodes (39): JobDetailPage(), JobListPage(), SortDirection, SortField, TypeFilter, ViewMode, EditDeliverableFormData, EditDeliverableModal() (+31 more)

### Community 1 - "backend/package.json"
Cohesion: 0.08
Nodes (24): author, description, devDependencies, tsx, @types/cookie-parser, @types/cors, @types/express, @types/node (+16 more)

### Community 2 - "dependencies"
Cohesion: 0.09
Nodes (21): axios, dependencies, axios, lucide-react, next, react, react-dom, react-toastify (+13 more)

### Community 3 - "compilerOptions"
Cohesion: 0.07
Nodes (28): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+20 more)

### Community 4 - "Frontend Build & Lint Tooling"
Cohesion: 0.13
Nodes (15): babel-plugin-react-compiler, eslint, eslint-config-next, devDependencies, babel-plugin-react-compiler, eslint, eslint-config-next, @types/node (+7 more)

### Community 6 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, body-parser, cookie-parser, cors, dotenv, express, helmet, @supabase/supabase-js (+7 more)

### Community 7 - "assignment/page.tsx"
Cohesion: 0.39
Nodes (6): AssignmentLogPage(), formatDateTime(), TabType, AssignmentHistoryRecord, EnrichedAssignmentHistory, getProjectAssignmentHistory()

### Community 8 - "workspace.ts"
Cohesion: 0.32
Nodes (9): MyTasksWorkspacePage(), SubmitClaimModal(), SubmitClaimModalProps, getUserWorkspaceHierarchy(), UserWorkspaceData, WorkspaceDeliverable, WorkspaceJob, WorkspaceSubtask (+1 more)

### Community 9 - "Next.js Build & Brand Assets"
Cohesion: 0.25
Nodes (7): nextConfig, Next.js Logo SVG, Vercel Logo SVG, Frontend Next.js App Readme, Geist Font Optimization, Vercel Platform Deployment, ProjectFlow Overview

### Community 10 - "dashboard/page.tsx"
Cohesion: 0.20
Nodes (12): DashboardPage(), DashboardProject, formatToIndonesianDate(), initialProjects, parseIndonesianDate(), SortDirection, SortField, userEnrolledProjectIds (+4 more)

### Community 11 - "admin-panel/page.tsx"
Cohesion: 0.09
Nodes (22): api, LoginPage(), geistMono, geistSans, metadata, AdminUserWithWorkload, SortDirection, SortField (+14 more)

### Community 12 - "LeftNavigationBar.tsx"
Cohesion: 0.40
Nodes (3): LeftNavigationBar(), MenuItem, SubMenuItem

### Community 13 - "graphify Agent Rules & Workflows"
Cohesion: 0.67
Nodes (3): graphify Rules, Knowledge Graph Integration, graphify Workflow

### Community 20 - "gantt.ts"
Cohesion: 0.21
Nodes (12): GanttChartPage(), PopoverState, DAY_NAMES_ID, formatISODate(), GanttDeliverableItem, GanttJobItem, GanttTaskItem, getProjectGanttData() (+4 more)

### Community 21 - "list/validations/page.tsx"
Cohesion: 0.14
Nodes (24): SortOrder, StatusTabType, ValidationListPage(), SortOrder, StatusTabType, ValidatorLogPage(), formatDateTime(), formatToIndonesianDate() (+16 more)

### Community 23 - "claims.ts"
Cohesion: 0.25
Nodes (11): DailyWorkLogPage(), SortOrder, MyClaimsWorkspacePage(), SortOrder, ClaimDetailsModal(), ClaimDetailsModalProps, Claim, EnrichedClaim (+3 more)

### Community 24 - "route.ts"
Cohesion: 0.10
Nodes (15): supabaseClient, AuthenticatedRequest, authService, requireAuth(), app, authService, userService, AuthService (+7 more)

### Community 30 - "team.ts"
Cohesion: 0.21
Nodes (12): TeamWorkloadPage(), InviteMemberFormData, InviteMemberModal(), InviteMemberModalProps, User, getAllUsersOverallWorkload(), getProjectTeamWorkload(), getTaskCalendarDays() (+4 more)

## Knowledge Gaps
- **142 isolated node(s):** `name`, `version`, `description`, `main`, `dev` (+137 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 168 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `dependencies` connect `dependencies` to `backend/package.json`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Why does `devDependencies` connect `Frontend Build & Lint Tooling` to `dependencies`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **What connects `name`, `version`, `description` to the rest of the system?**
  _142 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[job_id]/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08599290780141844 - nodes in this community are weakly interconnected._
- **Should `backend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Should `dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._