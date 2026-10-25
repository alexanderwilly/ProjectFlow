"use client";

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import ServerUnavailable from '@/components/ServerUnavailable';

export default function AuthGuard({ children }: { children: ReactNode }) {
  const { user, isLoading, serverUnavailable, retrySession } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Only a confirmed sign-out goes to the sign-in page; an outage stays here
    // so the user can retry and keep their place.
    if (!isLoading && !user && !serverUnavailable) {
      router.replace('/sign-in');
    }
  }, [user, isLoading, serverUnavailable, router]);

  if (!isLoading && serverUnavailable) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ServerUnavailable onRetry={retrySession} />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#f9fafb',
          fontFamily: 'inherit',
          color: '#4b5563',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            border: '3px solid #e5e7eb',
            borderTopColor: '#0d6efd',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
        <p style={{ marginTop: '1rem', fontSize: '0.875rem', fontWeight: 500 }}>
          Verifying session...
        </p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
}
