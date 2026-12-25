"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { ErrorState, LoadingState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useMembers, useTransferOwnership } from "@/lib/workspace/organization";

export function TransferOwnership() {
  const { t } = useI18n();
  const { data, error, isPending, refetch } = useMembers();
  const transfer = useTransferOwnership();
  const [userId, setUserId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const items = (data ?? [])
    .filter(({ role }) => role !== "owner")
    .map((member) => ({
      value: member.user_id,
      label: `${member.first_name} ${member.second_name} (${member.email})`,
    }));
  const selected = items.find(({ value }) => value === userId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("organization.transferTitle")}</h2>
        </CardTitle>
        <CardDescription>{t("organization.transferBody")}</CardDescription>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <LoadingState rows={1} />
        ) : !data ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : items.length === 0 ? (
          <p className="text-sm">{t("organization.transferNobody")}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Select items={items} value={selected?.value ?? null} onValueChange={setUserId}>
              <SelectTrigger className="max-w-full" aria-label={t("organization.newOwner")}>
                <SelectValue placeholder={t("organization.newOwner")} />
              </SelectTrigger>
              <SelectContent>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              disabled={!selected}
              onClick={() => {
                transfer.reset();
                setIsOpen(true);
              }}
            >
              {t("organization.transfer")}
            </Button>
          </div>
        )}
        <ConfirmDialog
          open={isOpen}
          title={t("organization.transferConfirm", { name: selected?.label ?? "" })}
          description={t("organization.transferWarning")}
          action={t("organization.transfer")}
          error={transfer.isError ? errorMessage(transfer.error, t) : null}
          isPending={transfer.isPending}
          onClose={() => setIsOpen(false)}
          onConfirm={() =>
            selected && transfer.mutate(selected.value, { onSuccess: () => setIsOpen(false) })
          }
        />
      </CardContent>
    </Card>
  );
}
