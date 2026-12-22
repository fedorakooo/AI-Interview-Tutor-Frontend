import {
  ChartLine,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { workspacePaths } from "@/lib/workspace/paths";
import { getWorkspacePermissions, type Workspace } from "@/lib/workspace/permissions";

export type NavigationItem = {
  href: string;
  label: TranslationKey;
  icon: LucideIcon;
  /** The address is a prefix of the other sections, so only the exact one is active. */
  isExact?: boolean;
};

/** The sections of one workspace. The sections of an organization go here in step 5.9. */
export function workspaceNavigation(workspace: Workspace): NavigationItem[] {
  const paths = workspacePaths(workspace.id);
  const permissions = getWorkspacePermissions(workspace);
  return [
    { href: paths.home, label: "nav.overview", icon: LayoutDashboard, isExact: true },
    ...(permissions.canTrainAlone
      ? [{ href: paths.newInterview, label: "nav.newInterview", icon: MessageSquare } as const]
      : []),
    { href: paths.interviews, label: "nav.history", icon: History, isExact: true },
    { href: paths.progress, label: "nav.progress", icon: ChartLine },
    ...(permissions.canTrainAlone
      ? [{ href: paths.cvs, label: "nav.cvs", icon: FileText } as const]
      : []),
    ...(permissions.canViewBilling
      ? [{ href: paths.plan, label: "nav.plan", icon: CreditCard } as const]
      : []),
  ];
}
