import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LeftNavigationBar from "@/components/LeftNavigationBar";
import ProjectReadOnlyBanner from "@/components/ProjectReadOnlyBanner";
import ServerUnavailable from "@/components/ServerUnavailable";
import { ProjectLockProvider } from "@/contexts/ProjectLockContext";
import type { ProjectLock } from "@/lib/locks";
import styles from "./layout.module.css";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ project_id: string }>;
}) {
  const { project_id } = await params;

  // Retrieve auth session token from cookies
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;

  if (!token) {
    redirect("/sign-in");
  }

  // Server-side call goes straight to the backend (no proxy hop), forwarding the
  // cookie by hand below. In production this is the Supabase Edge Function base.
  const backendUrl = process.env.BACKEND_INTERNAL_URL || "http://localhost:8000";

  // Resolved from the same /access call that guards the route, so the lock can
  // never drift from what the API will actually enforce on a write.
  let lock: ProjectLock | null = null;
  // An unreachable backend says nothing about project access, so it shows the
  // outage notice (with a retry) instead of "forbidden".
  let serverUnavailable = false;

  try {
    const res = await fetch(`${backendUrl}/api/projects/${project_id}/access`, {
      headers: {
        Cookie: `access_token=${token}`,
      },
      cache: "no-store",
    });

    if (res.status === 401) {
      redirect("/sign-in");
    }

    if (res.status >= 500) {
      serverUnavailable = true;
    } else {
      if (!res.ok) {
        // 403 Forbidden or 404 Project Not Found -> redirect to forbidden page
        redirect("/user/forbidden");
      }

      const body = await res.json();
      lock = body?.data?.lock ?? null;
    }
  } catch (error: any) {
    // Next.js redirection throws an error with digest starting with NEXT_REDIRECT
    if (error?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    console.error("Project access verification error:", error);
    serverUnavailable = true;
  }

  if (serverUnavailable) {
    return <ServerUnavailable />;
  }

  return (
    <ProjectLockProvider lock={lock}>
      <div className={styles.projectLayout}>
        <LeftNavigationBar />
        <div className={styles.projectContent}>
          <ProjectReadOnlyBanner />
          {children}
        </div>
      </div>
    </ProjectLockProvider>
  );
}
