"use client";

import { createContext, useContext, type ReactNode } from "react";
import { EMPTY_LOCK, type ProjectLock } from "@/lib/locks";

const ProjectLockContext = createContext<ProjectLock>(EMPTY_LOCK);

export function ProjectLockProvider({
  lock,
  children,
}: {
  lock: ProjectLock | null | undefined;
  children: ReactNode;
}) {
  return (
    <ProjectLockContext.Provider value={lock ?? EMPTY_LOCK}>
      {children}
    </ProjectLockContext.Provider>
  );
}

/**
 * Returns the current project's lock. Safe outside a provider — it falls back to
 * an unlocked project rather than throwing, so shared components can call it.
 */
export function useProjectLock(): ProjectLock {
  return useContext(ProjectLockContext);
}
