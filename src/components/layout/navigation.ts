import {
  BookOpenCheck,
  Brain,
  Building2,
  ChartLine,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  LayoutTemplate,
  MessageSquare,
  Users,
  type LucideIcon,
} from "lucide-react";
import { extensionNavigation } from "@/extension/navigation";
import type { Locale, TranslationKey } from "@/lib/i18n/dictionaries";
import { NO_FEATURES, type Features } from "@/lib/workspace/features";
import { workspacePaths } from "@/lib/workspace/paths";
import { getWorkspacePermissions, type Workspace } from "@/lib/workspace/permissions";

export type NavigationItem = {
  href: string;
  /** The closed edition brings its own texts, which the dictionary of this repository does not have. */
  label: TranslationKey | Record<Locale, string>;
  icon: LucideIcon;
  /** The address is a prefix of the other sections, so only the exact one is active. */
  isExact?: boolean;
};

/** The sections of one workspace, together with those of the extension. */
export function buildWorkspaceNavigation(
  workspace: Workspace,
  features: Features = NO_FEATURES,
  planLabel: TranslationKey | null = "nav.plan",
): NavigationItem[] {
  const paths = workspacePaths(workspace.id);
  const permissions = getWorkspacePermissions(workspace);
  return [
    { href: paths.home, label: "nav.overview", icon: LayoutDashboard, isExact: true },
    ...(permissions.canTrainAlone
      ? [{ href: paths.newInterview, label: "nav.newInterview", icon: MessageSquare } as const]
      : []),
    { href: paths.interviews, label: "nav.history", icon: History, isExact: true },
    { href: paths.progress, label: "nav.progress", icon: ChartLine },
    ...(features.knowledge
      ? [{ href: paths.knowledge, label: "nav.knowledge", icon: Brain } as const]
      : []),
    ...(features.quizzes
      ? [{ href: paths.quizzes, label: "nav.quizzes", icon: BookOpenCheck } as const]
      : []),
    // The CVs stay reachable after an organization turns self-training off, or nobody could delete them.
    { href: paths.cvs, label: "nav.cvs", icon: FileText },
    ...extensionNavigation(workspace).map(({ path, ...item }) => ({
      ...item,
      href: `${paths.home}/${path}`,
    })),
    ...(permissions.canManageTemplates
      ? [{ href: paths.templates, label: "nav.templates", icon: LayoutTemplate } as const]
      : []),
    ...(permissions.canManageMembers
      ? [{ href: paths.members, label: "nav.members", icon: Users } as const]
      : []),
    ...(permissions.canViewBilling && planLabel
      ? [{ href: paths.plan, label: planLabel, icon: CreditCard } as const]
      : []),
    ...(workspace.kind === "organization"
      ? [{ href: paths.settings, label: "nav.organization", icon: Building2 } as const]
      : []),
  ];
}
