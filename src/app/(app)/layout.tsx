"use client";

import { BlockedUserModal } from "@/components/auth/blocked-user-modal";
import { ErrorState } from "@/components/common/states";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { useRequiredAuth } from "@/lib/hooks/use-auth";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isBlocked, hasToken, error, reload, logout } =
    useRequiredAuth();

  if (isBlocked) return <BlockedUserModal open onLogout={logout} />;
  if (isAuthenticated) return <AppShell>{children}</AppShell>;
  if (error && hasToken && !isLoading) {
    return (
      <main className="mx-auto max-w-lg p-6">
        <ErrorState error={error} onRetry={() => void reload()} />
      </main>
    );
  }
  return <DashboardSkeleton />;
}
