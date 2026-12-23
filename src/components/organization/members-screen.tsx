"use client";

import { Trash2, X } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common/states";
import { InviteForm } from "@/components/organization/invite-form";
import { RoleSelect } from "@/components/organization/role-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Invitation, Member } from "@/lib/api/workspaces";
import { useAuth } from "@/lib/hooks/use-auth";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import {
  useCancelInvitation,
  useChangeRole,
  useInvitations,
  useMembers,
  useRemoveMember,
} from "@/lib/workspace/organization";
import { canManageRole } from "@/lib/workspace/permissions";
import { useWorkspace } from "@/lib/workspace/provider";

export function MembersScreen() {
  const { t } = useI18n();
  const { permissions } = useWorkspace();
  if (!permissions.canManageMembers) return <EmptyState title={t("organization.managersOnly")} />;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader title={t("nav.members")} description={t("members.description")} />
      <InviteForm />
      <Invitations />
      <Members />
    </div>
  );
}

function Members() {
  const { t, locale } = useI18n();
  const { workspace, permissions } = useWorkspace();
  const { user } = useAuth();
  const { data, error, isPending, refetch } = useMembers();
  const changeRole = useChangeRole();
  const remove = useRemoveMember();
  const [selected, setSelected] = useState<Member | null>(null);
  const nameOf = (member: Member) => `${member.first_name} ${member.second_name}`;

  return (
    <section aria-labelledby="members" className="space-y-3">
      <h2 id="members" className="text-xl font-semibold">
        {t("members.active")}
      </h2>
      {changeRole.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(changeRole.error, t)}
        </p>
      )}
      {isPending ? (
        <LoadingState />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ul className="divide-y rounded-xl border">
          {data.map((member) => (
            <li key={member.user_id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {nameOf(member)}
                  {member.user_id === user?.id && ` (${t("members.you")})`}
                </p>
                <p className="truncate text-sm text-muted-foreground">{member.email}</p>
                <p className="text-sm text-muted-foreground">
                  {t("members.joined", { date: formatDate(member.joined_at, locale) })}
                </p>
              </div>
              {permissions.canManageAdmins && member.role !== "owner" ? (
                <RoleSelect
                  label={t("members.roleOf", { name: nameOf(member) })}
                  value={member.role}
                  disabled={changeRole.isPending}
                  onChange={(role) => changeRole.mutate({ userId: member.user_id, role })}
                />
              ) : (
                <Badge variant="outline">{t(`role.${member.role}`)}</Badge>
              )}
              {canManageRole(workspace, member.role) && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("members.removeOne", { name: nameOf(member) })}
                  onClick={() => {
                    remove.reset();
                    setSelected(member);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={selected !== null}
        title={t("members.removeTitle", { name: selected ? nameOf(selected) : "" })}
        description={t("members.removeBody")}
        action={t("members.remove")}
        error={remove.isError ? errorMessage(remove.error, t) : null}
        isPending={remove.isPending}
        onClose={() => setSelected(null)}
        onConfirm={() =>
          selected && remove.mutate(selected.user_id, { onSuccess: () => setSelected(null) })
        }
      />
    </section>
  );
}

function Invitations() {
  const { t, locale } = useI18n();
  const { workspace } = useWorkspace();
  const { data, error, isPending, refetch } = useInvitations();
  const cancel = useCancelInvitation();
  const [selected, setSelected] = useState<Invitation | null>(null);

  return (
    <section aria-labelledby="invitations" className="space-y-3">
      <h2 id="invitations" className="text-xl font-semibold">
        {t("members.invitations")}
      </h2>
      {isPending ? (
        <LoadingState rows={1} />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("members.noInvitations")}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {data.map((invitation) => (
            <li key={invitation.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{invitation.email}</p>
                <p className="text-sm text-muted-foreground">
                  {t("members.expires", { date: formatDate(invitation.expires_at, locale) })}
                </p>
              </div>
              <Badge variant="outline">{t(`role.${invitation.role}`)}</Badge>
              {canManageRole(workspace, invitation.role) && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("members.cancelOne", { email: invitation.email })}
                  onClick={() => {
                    cancel.reset();
                    setSelected(invitation);
                  }}
                >
                  <X className="size-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={selected !== null}
        title={t("members.cancelTitle")}
        description={t("members.cancelBody", { email: selected?.email ?? "" })}
        action={t("members.cancelInvitation")}
        error={cancel.isError ? errorMessage(cancel.error, t) : null}
        isPending={cancel.isPending}
        onClose={() => setSelected(null)}
        onConfirm={() =>
          selected && cancel.mutate(selected.id, { onSuccess: () => setSelected(null) })
        }
      />
    </section>
  );
}
