"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { RoleSelect } from "@/components/organization/role-select";
import { getSeatProblem, SeatsNotice } from "@/components/organization/seats-notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { invitationSchema, type InvitationFormValues } from "@/lib/validations/organization";
import { useInvite } from "@/lib/workspace/organization";
import { useWorkspace } from "@/lib/workspace/provider";
import { useEntitlements } from "@/lib/workspace/queries";

export function InviteForm() {
  const { t } = useI18n();
  const { permissions } = useWorkspace();
  const { data: entitlements } = useEntitlements();
  const invite = useInvite();
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InvitationFormValues>({
    resolver: zodResolver(invitationSchema),
    defaultValues: { email: "", role: "member" },
  });
  const hasNoSeat = !!entitlements && getSeatProblem(entitlements) !== null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("members.inviteTitle")}</h2>
        </CardTitle>
        <CardDescription>{t("members.inviteBody")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {entitlements && !hasNoSeat && (
          <p className="text-sm text-muted-foreground">
            {entitlements.is_unlimited
              ? t("seats.count", { taken: entitlements.seats.taken })
              : t("seats.taken", entitlements.seats)}
          </p>
        )}
        {entitlements && <SeatsNotice entitlements={entitlements} />}
        <form
          className="space-y-4"
          noValidate
          onSubmit={handleSubmit((values) => invite.mutate(values, { onSuccess: () => reset() }))}
        >
          <FormField
            id="invitation-email"
            label="auth.email"
            type="email"
            autoComplete="off"
            error={errors.email}
            {...register("email")}
          />
          {permissions.canManageAdmins && (
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <div className="space-y-2">
                  <RoleSelect
                    label={t("members.role")}
                    value={field.value}
                    onChange={field.onChange}
                  />
                  <p className="text-sm text-muted-foreground">{t("members.adminHint")}</p>
                </div>
              )}
            />
          )}
          {invite.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(invite.error, t, {
                PLAN_REQUIRED: "seats.noPlanBody",
                ALREADY_MEMBER: "members.alreadyMember",
              })}
            </p>
          )}
          {invite.isSuccess && (
            <p role="status" className="text-sm">
              {t("members.invited", { email: invite.data.email })}
            </p>
          )}
          <Button type="submit" disabled={invite.isPending || hasNoSeat}>
            {t(invite.isPending ? "auth.sending" : "members.invite")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
