"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AssignableRole } from "@/lib/api/workspaces";
import { useI18n } from "@/lib/i18n/provider";

const ROLES: AssignableRole[] = ["member", "admin"];

export function RoleSelect({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: AssignableRole;
  disabled?: boolean;
  onChange: (role: AssignableRole) => void;
}) {
  const { t } = useI18n();
  const items = ROLES.map((role) => ({ value: role, label: t(`role.${role}`) }));
  return (
    <Select
      items={items}
      value={value}
      disabled={disabled}
      onValueChange={(role) => role && role !== value && onChange(role)}
    >
      <SelectTrigger aria-label={label}>
        <SelectValue />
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
