# Graph Report - ProjectFlow  (2026-09-20)

## Corpus Check
- 78 files · ~101,997 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 504 nodes · 707 edges · 35 communities (20 shown, 8 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.82)
- Token cost: 48,000 input · 2,864 output

## Community Hubs (Navigation)
- App Shell & Authentication
- Project Service Data Types
- Job & Task List Management
- Project Service Business Logic
- Frontend Dependencies
- README Project Overview
- Backend Auth & User API
- Frontend TypeScript Config
- Validation Workflow
- Job & Workspace Data Layer
- Project Dashboard Page
- Claims & Daily Work Logs
- Gantt Chart Timeline
- Supabase TypeScript Config
- Task Claim Submission
- Assignment History Logs
- Deno Backend Dependencies
- Team Workload Data
- Next.js Config & Vercel Assets
- Vercel Deployment Config
- Graphify Agent Rules
- Frontend Agent Docs
- ESLint Config
- File Icon Asset
- Globe Icon Asset
- Login Icon Asset
- Next.js Logo Asset
- Window Icon Asset

## God Nodes (most connected - your core abstractions)
1. `ProjectService` - 40 edges
2. `api` - 26 edges
3. `useAuth()` - 25 edges
4. `compilerOptions` - 16 edges
5. `ProjectEnrolledUser` - 13 edges
6. `ProjectFlow` - 11 edges
7. `compilerOptions` - 10 edges
8. `EnrichedValidation` - 9 edges
9. `imports` - 8 edges
10. `include` - 7 edges

## Surprising Connections (you probably didn't know these)
- `Vercel Platform Deployment` --references--> `Vercel Logo SVG`  [INFERRED]
  frontend/README.md → frontend/public/vercel.svg
- `ValidationListPage()` --calls--> `useAuth()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/validations/page.tsx → frontend/src/contexts/AuthContext.tsx
- `LoginPage()` --calls--> `useAuth()`  [EXTRACTED]
  frontend/src/app/(auth)/sign-in/page.tsx → frontend/src/contexts/AuthContext.tsx
- `AdminPanelPage()` --calls--> `useAuth()`  [EXTRACTED]
  frontend/src/app/user/admin-panel/page.tsx → frontend/src/contexts/AuthContext.tsx
- `EnrichedDeliverableTask` --references--> `ProjectEnrolledUser`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/jobs/[job_id]/page.tsx → frontend/src/components/NewJobModal.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Jobs -> Deliverables -> Tasks WBS Hierarchy** — readme_hierarchical_wbs, readme_jobs, readme_deliverables, readme_tasks [EXTRACTED 1.00]
- **Claim & Verify Validation Flow** — readme_claim_verify_workflow, readme_frontend_src_app_workspace, readme_frontend_src_components_validationdetails_modal, readme_quality_validation_workflow [INFERRED 0.85]
- **Deployment Architecture (Frontend on Vercel, API on Supabase)** — readme_nextjs, readme_vercel, readme_express_api, readme_supabase [EXTRACTED 1.00]

## Communities (35 total, 8 thin omitted)

### Community 0 - "App Shell & Authentication"
Cohesion: 0.05
Nodes (47): api, LoginPage(), geistMono, geistSans, metadata, AdminPanelPage(), AdminUserWithWorkload, SortDirection (+39 more)

### Community 1 - "Project Service Data Types"
Cohesion: 0.05
Nodes (43): CreateDeliverableInput, CreateJobInput, CreateProjectInput, CreateTaskInput, EnrichedDeliverableTask, EnrichedJobDeliverable, EnrichedProjectJob, GanttDeliverableItem (+35 more)

### Community 2 - "Job & Task List Management"
Cohesion: 0.08
Nodes (31): EnrichedDeliverableTask, EnrichedJobDeliverable, JobDetailData, JobDetailResponse, EnrichedJob, ProjectInfo, SortDirection, SortField (+23 more)

### Community 4 - "Frontend Dependencies"
Cohesion: 0.05
Nodes (36): axios, babel-plugin-react-compiler, eslint, eslint-config-next, dependencies, axios, lucide-react, next (+28 more)

### Community 5 - "README Project Overview"
Cohesion: 0.07
Nodes (33): /api/* Same-Origin Rewrite, Claim & Verify Workflow, Deliverables, Express API (on Deno, Supabase Edge Function), frontend/next.config.ts (/api/* rewrite to backend), frontend/src/app/user/admin-panel (Platform User Directory & Admin Panel), frontend/src/app/user/dashboard (Main Projects Dashboard), frontend/.../project/[project_id]/gantt (Gantt Chart timeline view) (+25 more)

### Community 6 - "Backend Auth & User API"
Cohesion: 0.09
Nodes (19): supabaseClient, ALLOWED_ORIGINS, app, authService, projectService, userService, AuthenticatedRequest, authService (+11 more)

### Community 7 - "Frontend TypeScript Config"
Cohesion: 0.07
Nodes (28): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+20 more)

### Community 8 - "Validation Workflow"
Cohesion: 0.14
Nodes (17): SortOrder, StatusTabType, ValidationListPage(), SortOrder, StatusTabType, ValidatorLogPage(), SortOrder, ValidateTaskModal() (+9 more)

### Community 9 - "Job & Workspace Data Layer"
Cohesion: 0.14
Nodes (19): calculateClaimedProgress(), calculateJobProgress(), calculateValidatedProgress(), Deliverable, EnrichedDeliverable, EnrichedJob, EnrichedTask, getEnrichedJobDetail() (+11 more)

### Community 10 - "Project Dashboard Page"
Cohesion: 0.12
Nodes (17): formatDateTime(), formatToIndonesianDate(), ProjectDashboardData, ProjectDashboardHeader, ProjectDashboardJobOverview, ProjectDashboardKPI, ProjectDashboardPage(), ProjectDashboardPendingValidation (+9 more)

### Community 11 - "Claims & Daily Work Logs"
Cohesion: 0.20
Nodes (10): DailyWorkLogPage(), SortOrder, SortOrder, ClaimDetailsModal(), ClaimDetailsModalProps, Claim, EnrichedClaim, getEnrichedClaims() (+2 more)

### Community 12 - "Gantt Chart Timeline"
Cohesion: 0.20
Nodes (11): PopoverState, DAY_NAMES_ID, formatISODate(), GanttDeliverableItem, GanttJobItem, GanttTaskItem, getProjectGanttData(), MONTH_NAMES_ID (+3 more)

### Community 13 - "Supabase TypeScript Config"
Cohesion: 0.15
Nodes (12): supabase/functions/api/**/*, compilerOptions, allowImportingTsExtensions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit (+4 more)

### Community 14 - "Task Claim Submission"
Cohesion: 0.20
Nodes (8): UserWorkspaceData, WorkspaceDeliverable, WorkspaceJob, WorkspaceSubtask, WorkspaceTask, SubmitClaimModal(), SubmitClaimModalProps, SubmitClaimTask

### Community 15 - "Assignment History Logs"
Cohesion: 0.28
Nodes (5): AssignmentLogPage(), formatDateTime(), TabType, AssignmentHistoryRecord, EnrichedAssignmentHistory

### Community 16 - "Deno Backend Dependencies"
Cohesion: 0.22
Nodes (8): imports, body-parser, cookie-parser, cors, dotenv, express, helmet, @supabase/supabase-js

### Community 17 - "Team Workload Data"
Cohesion: 0.43
Nodes (6): getAllUsersOverallWorkload(), getProjectTeamWorkload(), getTaskCalendarDays(), getUserOverallWorkload(), UserOverallWorkload, WorkloadLevel

### Community 18 - "Next.js Config & Vercel Assets"
Cohesion: 0.33
Nodes (5): nextConfig, Vercel Logo SVG, Frontend Next.js App Readme, Geist Font Optimization, Vercel Platform Deployment

### Community 19 - "Vercel Deployment Config"
Cohesion: 0.50
Nodes (3): regions, $schema, sin1

### Community 20 - "Graphify Agent Rules"
Cohesion: 0.67
Nodes (3): graphify Rules, Knowledge Graph Integration, graphify Workflow

## Knowledge Gaps
- **228 isolated node(s):** `eslintConfig`, `nextConfig`, `name`, `version`, `private` (+223 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 269 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `api` connect `App Shell & Authentication` to `Job & Task List Management`, `Validation Workflow`, `Project Dashboard Page`, `Claims & Daily Work Logs`, `Gantt Chart Timeline`, `Task Claim Submission`, `Assignment History Logs`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Why does `ProjectService` connect `Project Service Business Logic` to `Project Service Data Types`, `Backend Auth & User API`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Why does `useAuth()` connect `App Shell & Authentication` to `Validation Workflow`, `Job & Task List Management`, `Project Dashboard Page`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **What connects `eslintConfig`, `nextConfig`, `name` to the rest of the system?**
  _228 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App Shell & Authentication` be split into smaller, more focused modules?**
  _Cohesion score 0.05081585081585081 - nodes in this community are weakly interconnected._
- **Should `Project Service Data Types` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._
- **Should `Job & Task List Management` be split into smaller, more focused modules?**
  _Cohesion score 0.08461538461538462 - nodes in this community are weakly interconnected._