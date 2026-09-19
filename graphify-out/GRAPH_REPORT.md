# Graph Report - ProjectFlow  (2026-09-19)

## Corpus Check
- 72 files · ~101,998 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 472 nodes · 672 edges · 34 communities (20 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `72377b7f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- jobs.ts
- project_service.ts
- devDependencies
- compilerOptions
- [project_id]/page.tsx
- ProjectService
- index.ts
- assignment/page.tsx
- team/page.tsx
- Next.js Build & Brand Assets
- compilerOptions
- tasks/page.tsx
- dashboard/page.tsx
- graphify Agent Rules & Workflows
- Agent Development Guidelines
- ESLint Configuration
- imports
- gantt.ts
- list/validations/page.tsx
- claims.ts
- vercel.json
- axios.ts
- useAuth
- File Icon Asset
- Globe Icon Asset
- Login Graphic Asset
- Window Icon Asset

## God Nodes (most connected - your core abstractions)
1. `ProjectService` - 40 edges
2. `api` - 26 edges
3. `useAuth()` - 25 edges
4. `compilerOptions` - 16 edges
5. `ProjectEnrolledUser` - 13 edges
6. `compilerOptions` - 10 edges
7. `EnrichedValidation` - 9 edges
8. `imports` - 8 edges
9. `include` - 7 edges
10. `AuthService` - 7 edges

## Surprising Connections (you probably didn't know these)
- `Vercel Platform Deployment` --references--> `Vercel Logo SVG`  [INFERRED]
  frontend/README.md → frontend/public/vercel.svg
- `ProjectFlow Overview` --conceptually_related_to--> `Frontend Next.js App Readme`  [INFERRED]
  README.md → frontend/README.md
- `JobListPage()` --calls--> `useAuth()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/jobs/page.tsx → frontend/src/contexts/AuthContext.tsx
- `ValidationListPage()` --calls--> `useAuth()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/validations/page.tsx → frontend/src/contexts/AuthContext.tsx
- `TeamWorkloadPage()` --calls--> `useAuth()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/team/page.tsx → frontend/src/contexts/AuthContext.tsx

## Import Cycles
- None detected.

## Communities (34 total, 7 thin omitted)

### Community 0 - "jobs.ts"
Cohesion: 0.14
Nodes (19): calculateClaimedProgress(), calculateJobProgress(), calculateValidatedProgress(), Deliverable, EnrichedDeliverable, EnrichedJob, EnrichedTask, getEnrichedJobDetail() (+11 more)

### Community 1 - "project_service.ts"
Cohesion: 0.05
Nodes (43): CreateDeliverableInput, CreateJobInput, CreateProjectInput, CreateTaskInput, EnrichedDeliverableTask, EnrichedJobDeliverable, EnrichedProjectJob, GanttDeliverableItem (+35 more)

### Community 2 - "devDependencies"
Cohesion: 0.05
Nodes (36): axios, babel-plugin-react-compiler, eslint, eslint-config-next, dependencies, axios, lucide-react, next (+28 more)

### Community 3 - "compilerOptions"
Cohesion: 0.07
Nodes (28): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+20 more)

### Community 4 - "[project_id]/page.tsx"
Cohesion: 0.16
Nodes (13): formatDateTime(), formatToIndonesianDate(), ProjectDashboardData, ProjectDashboardHeader, ProjectDashboardJobOverview, ProjectDashboardKPI, ProjectDashboardPage(), ProjectDashboardPendingValidation (+5 more)

### Community 6 - "index.ts"
Cohesion: 0.09
Nodes (19): supabaseClient, ALLOWED_ORIGINS, app, authService, projectService, userService, AuthenticatedRequest, authService (+11 more)

### Community 7 - "assignment/page.tsx"
Cohesion: 0.28
Nodes (5): AssignmentLogPage(), formatDateTime(), TabType, AssignmentHistoryRecord, EnrichedAssignmentHistory

### Community 8 - "team/page.tsx"
Cohesion: 0.17
Nodes (13): ProjectTeamData, TeamWorkloadPage(), InviteMemberFormData, InviteMemberModal(), InviteMemberModalProps, User, getAllUsersOverallWorkload(), getProjectTeamWorkload() (+5 more)

### Community 9 - "Next.js Build & Brand Assets"
Cohesion: 0.25
Nodes (7): nextConfig, Next.js Logo SVG, Vercel Logo SVG, Frontend Next.js App Readme, Geist Font Optimization, Vercel Platform Deployment, ProjectFlow Overview

### Community 10 - "compilerOptions"
Cohesion: 0.15
Nodes (12): supabase/functions/api/**/*, compilerOptions, allowImportingTsExtensions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit (+4 more)

### Community 11 - "tasks/page.tsx"
Cohesion: 0.20
Nodes (8): UserWorkspaceData, WorkspaceDeliverable, WorkspaceJob, WorkspaceSubtask, WorkspaceTask, SubmitClaimModal(), SubmitClaimModalProps, SubmitClaimTask

### Community 12 - "dashboard/page.tsx"
Cohesion: 0.21
Nodes (11): DashboardPage(), DashboardProject, formatToIndonesianDate(), parseIndonesianDate(), SortDirection, SortField, ViewMode, NewProjectFormData (+3 more)

### Community 13 - "graphify Agent Rules & Workflows"
Cohesion: 0.67
Nodes (3): graphify Rules, Knowledge Graph Integration, graphify Workflow

### Community 16 - "imports"
Cohesion: 0.22
Nodes (8): imports, body-parser, cookie-parser, cors, dotenv, express, helmet, @supabase/supabase-js

### Community 20 - "gantt.ts"
Cohesion: 0.20
Nodes (11): PopoverState, DAY_NAMES_ID, formatISODate(), GanttDeliverableItem, GanttJobItem, GanttTaskItem, getProjectGanttData(), MONTH_NAMES_ID (+3 more)

### Community 21 - "list/validations/page.tsx"
Cohesion: 0.14
Nodes (17): SortOrder, StatusTabType, ValidationListPage(), SortOrder, StatusTabType, ValidatorLogPage(), SortOrder, ValidateTaskModal() (+9 more)

### Community 23 - "claims.ts"
Cohesion: 0.20
Nodes (10): DailyWorkLogPage(), SortOrder, SortOrder, ClaimDetailsModal(), ClaimDetailsModalProps, Claim, EnrichedClaim, getEnrichedClaims() (+2 more)

### Community 24 - "vercel.json"
Cohesion: 0.50
Nodes (3): regions, $schema, sin1

### Community 25 - "axios.ts"
Cohesion: 0.08
Nodes (37): api, EnrichedDeliverableTask, EnrichedJobDeliverable, JobDetailData, JobDetailResponse, EnrichedJob, JobListPage(), ProjectInfo (+29 more)

### Community 28 - "useAuth"
Cohesion: 0.07
Nodes (27): LoginPage(), geistMono, geistSans, metadata, AdminPanelPage(), AdminUserWithWorkload, SortDirection, SortField (+19 more)

## Knowledge Gaps
- **212 isolated node(s):** `eslintConfig`, `nextConfig`, `name`, `version`, `private` (+207 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 253 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `api` connect `axios.ts` to `[project_id]/page.tsx`, `assignment/page.tsx`, `team/page.tsx`, `tasks/page.tsx`, `dashboard/page.tsx`, `gantt.ts`, `list/validations/page.tsx`, `claims.ts`, `useAuth`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Why does `ProjectService` connect `ProjectService` to `project_service.ts`, `index.ts`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Why does `useAuth()` connect `useAuth` to `[project_id]/page.tsx`, `team/page.tsx`, `dashboard/page.tsx`, `list/validations/page.tsx`, `axios.ts`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **What connects `eslintConfig`, `nextConfig`, `name` to the rest of the system?**
  _212 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `jobs.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1422924901185771 - nodes in this community are weakly interconnected._
- **Should `project_service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.05405405405405406 - nodes in this community are weakly interconnected._