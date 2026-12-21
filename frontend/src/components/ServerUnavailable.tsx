"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SERVER_UNAVAILABLE_MESSAGE } from "@/app/api/axios";

/**
 * Shown in place of a page when the API can't be reached. "Try again" re-runs
 * the server components (router.refresh) so server-side guards such as the
 * admin and project layouts check access again, plus whatever `onRetry` adds
 * (AuthGuard uses it to re-check the session first).
 */
export default function ServerUnavailable({ onRetry }: { onRetry?: () => Promise<void> }) {
  const router = useRouter();
  const [isRetrying, setIsRetrying] = useState(false);

  const retry = async () => {
    setIsRetrying(true);
    try {
      await onRetry?.();
      router.refresh();
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div
      role="alert"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.75rem",
        minHeight: "60vh",
        padding: "1.5rem",
        fontFamily: "inherit",
        color: "#4b5563",
        textAlign: "center",
      }}
    >
      <p style={{ margin: 0, fontSize: "1rem", fontWeight: 600, color: "#111827" }}>Server unavailable</p>
      <p style={{ margin: 0, fontSize: "0.875rem", maxWidth: "28rem" }}>{SERVER_UNAVAILABLE_MESSAGE}</p>
      <button
        type="button"
        onClick={retry}
        disabled={isRetrying}
        style={{
          marginTop: "0.5rem",
          padding: "0.5rem 1.25rem",
          border: "none",
          borderRadius: "6px",
          backgroundColor: "#0d6efd",
          color: "#ffffff",
          fontSize: "0.875rem",
          fontWeight: 600,
          cursor: isRetrying ? "wait" : "pointer",
          opacity: isRetrying ? 0.7 : 1,
        }}
      >
        {isRetrying ? "Trying…" : "Try again"}
      </button>
    </div>
  );
}
