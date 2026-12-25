"use client";

import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/lib/i18n/provider";
import { workspacePaths } from "@/lib/workspace/paths";
import type { Workspace } from "@/lib/workspace/permissions";

export function WorkspaceSwitcher({
  workspaces,
  current,
  onNavigate,
}: {
  workspaces: Workspace[];
  current: Workspace | undefined;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const items = workspaces.map((workspace) => ({
    value: workspace.id,
    label: workspace.kind === "personal" ? t("workspace.personal") : workspace.name,
  }));

  return (
    <Select
      items={items}
      value={current?.id ?? null}
      onValueChange={(workspaceId) => {
        if (!workspaceId || workspaceId === current?.id) return;
        onNavigate?.();
        router.push(workspacePaths(workspaceId).home);
      }}
    >
      <SelectTrigger className="w-full" aria-label={t("workspace.switch")}>
        <SelectValue placeholder={t("workspace.switch")} />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
