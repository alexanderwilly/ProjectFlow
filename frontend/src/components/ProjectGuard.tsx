"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/app/api/axios";
import { useAuth } from "@/contexts/AuthContext";

interface ProjectGuardProps {
  projectId: string;
  children: ReactNode;
}

export default function ProjectGuard({
  projectId,
  children,
}: ProjectGuardProps) {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [isVerifying, setIsVerifying] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const verifyAccess = async () => {
      // Wait until auth context resolves
      if (isAuthLoading) return;

      // If user is not authenticated, AuthGuard will handle redirection to /sign-in
      if (!user) {
        if (isMounted) setIsVerifying(false);
        return;
      }

      if (!projectId) {
        router.replace("/user/dashboard");
        return;
      }

      try {
        setIsVerifying(true);
        const res = await api.get(`/projects/${projectId}/access`);

        if (isMounted && res.data?.authorized) {
          setIsAuthorized(true);
        }
      } catch (err: any) {
        if (!isMounted) return;

        const status = err.response?.status;
        if (status === 403) {
          // Unauthorized: redirect to 403 Forbidden page
          router.replace("/user/forbidden");
        } else if (status === 404) {
          // Project does not exist: redirect to dashboard
          router.replace("/user/dashboard");
        } else {
          // Other error: redirect to forbidden as safety fallback
          router.replace("/user/forbidden");
        }
      } finally {
        if (isMounted) {
          setIsVerifying(false);
        }
      }
    };

    verifyAccess();

    return () => {
      isMounted = false;
    };
  }, [projectId, user, isAuthLoading, router]);

  if (isAuthLoading || isVerifying) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "60vh",
          gap: "1rem",
          color: "#4b5563",
          fontFamily: "inherit",
        }}
      >
        <div
          style={{
            width: "36px",
            height: "36px",
            border: "3px solid #e5e7eb",
            borderTopColor: "#0d6efd",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
        <p style={{ fontSize: "0.875rem", fontWeight: 500 }}>
          Verifying project access...
        </p>
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
}
