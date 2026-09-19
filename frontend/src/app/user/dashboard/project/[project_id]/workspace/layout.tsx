"use client";

import React, { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  useEffect(() => {
    if (!isLoading && user?.is_admin) {
      router.replace(`/user/dashboard/project/${projectId}`);
    }
  }, [isLoading, user, projectId, router]);

  if (isLoading || user?.is_admin) {
    return null;
  }

  return <>{children}</>;
}
