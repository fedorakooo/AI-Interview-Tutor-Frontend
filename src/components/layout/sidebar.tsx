"use client";

import { LogOut, Plus, Shield, User, Wrench } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import type { NavigationItem } from "@/components/layout/navigation";
import { workspaceNavigation } from "@/components/layout/navigation";
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { featureFlags } from "@/lib/feature-flags";
import { useAuth } from "@/lib/hooks/use-auth";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { useFeatures } from "@/lib/workspace/features";
import { findHomeWorkspace } from "@/lib/workspace/permissions";
import { usePlanLabel, useWorkspaces } from "@/lib/workspace/queries";

type SidebarProps = {
  className?: string;
  onNavigate?: () => void;
};

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const { user, logout, isAdmin } = useAuth();
  const { data: workspaces = [] } = useWorkspaces();
  const { t, locale } = useI18n();

  const current = workspaces.find(({ id }) => id === workspaceId);
  // The account pages belong to no workspace, but the way back must stay visible.
  const shown = current ?? (workspaceId ? undefined : findHomeWorkspace(workspaces));

  const features = useFeatures(shown?.id);
  const planLabel = usePlanLabel(shown);
  const accountItems: NavigationItem[] = [
    { href: "/organizations/new", label: "nav.newOrganization", icon: Plus },
    { href: "/profile", label: "nav.profile", icon: User },
    ...(isAdmin ? [{ href: "/admin/users", label: "nav.adminUsers", icon: Shield } as const] : []),
    ...(isAdmin && featureFlags.adminOps()
      ? [{ href: "/admin/ops", label: "nav.adminOps", icon: Wrench } as const]
      : []),
  ];

  const renderItem = ({ href, label, icon: Icon, isExact }: NavigationItem) => {
    const isActive = pathname === href || (!isExact && pathname.startsWith(`${href}/`));
    return (
      <Link
        key={href}
        href={href}
        onClick={onNavigate}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          buttonVariants({ variant: isActive ? "secondary" : "ghost" }),
          "w-full justify-start",
          isActive && "font-medium",
        )}
      >
        <Icon className="mr-2 size-4" />
        {typeof label === "string" ? t(label) : label[locale]}
      </Link>
    );
  };

  return (
    <aside className={cn("flex w-64 flex-col border-r bg-card", className)}>
      <div className="space-y-3 p-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="px-2 text-lg font-semibold tracking-tight"
        >
          AI Interview Tutor
        </Link>
        {user && (
          <p className="truncate px-2 text-sm text-muted-foreground">
            {user.first_name} {user.second_name}
          </p>
        )}
        {workspaces.length > 0 && (
          <WorkspaceSwitcher workspaces={workspaces} current={shown} onNavigate={onNavigate} />
        )}
      </div>

      <Separator />

      <nav aria-label={t("nav.label")} className="flex-1 space-y-1 overflow-y-auto p-4">
        {shown && workspaceNavigation(shown, features, planLabel).map(renderItem)}
        <Separator className="my-3" />
        {accountItems.map(renderItem)}
      </nav>

      <div className="p-4">
        <Button
          variant="outline"
          className="w-full justify-start"
          onClick={() => {
            onNavigate?.();
            logout();
          }}
        >
          <LogOut className="mr-2 size-4" />
          {t("nav.logout")}
        </Button>
      </div>
    </aside>
  );
}
