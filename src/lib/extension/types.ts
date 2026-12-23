import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import type { Locale } from "@/lib/i18n/dictionaries";
import type { Workspace } from "@/lib/workspace/permissions";

export type ExtensionNavigationItem = {
  /** The address after `/w/{workspaceId}/`, without a slash at the start. */
  path: string;
  label: Record<Locale, string>;
  icon: LucideIcon;
  isExact?: boolean;
};

/** Returns the menu items for the workspace and the role in it. */
export type ExtensionNavigation = (workspace: Workspace) => ExtensionNavigationItem[];

export type ExtensionPage = {
  /** The address after `/w/{workspaceId}/`. A part like `:id` accepts any value and becomes a parameter. */
  path: string;
  /** A client component. It is inside the workspace, so `useWorkspace()` works in it. */
  component: ComponentType<{ params: Record<string, string> }>;
};
