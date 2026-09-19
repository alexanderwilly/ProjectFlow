import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Guards the admin panel: only administrators (is_admin = true) may access the admin panel.
 * Non-admin users are strictly redirected to /user/forbidden.
 */
export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;

  if (!token) {
    redirect("/sign-in");
  }

  const backendUrl = process.env.BACKEND_INTERNAL_URL || "http://localhost:8000";

  try {
    const res = await fetch(`${backendUrl}/api/auth/me`, {
      headers: {
        Cookie: `access_token=${token}`,
      },
      cache: "no-store",
    });

    if (res.status === 401) {
      redirect("/sign-in");
    }

    if (!res.ok) {
      redirect("/user/forbidden");
    }

    const body = await res.json();
    const isAdmin = !!body?.data?.is_admin;

    if (!isAdmin) {
      redirect("/user/forbidden");
    }
  } catch (error: any) {
    // Next.js redirection throws an error with digest starting with NEXT_REDIRECT
    if (error?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    console.error("Admin panel access verification error:", error);
    redirect("/user/forbidden");
  }

  return <>{children}</>;
}
