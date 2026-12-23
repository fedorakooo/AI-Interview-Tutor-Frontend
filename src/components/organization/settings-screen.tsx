"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { EmptyState, PageHeader } from "@/components/common/states";
import { CloseOrganization } from "@/components/organization/close-organization";
import { TransferOwnership } from "@/components/organization/transfer-ownership";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { organizationSchema, type OrganizationFormValues } from "@/lib/validations/organization";
import { useUpdateOrganization } from "@/lib/workspace/organization";
import { useWorkspace } from "@/lib/workspace/provider";

export function SettingsScreen() {
  const { t } = useI18n();
  const { workspace, permissions } = useWorkspace();
  if (workspace.kind === "personal") return <EmptyState title={t("organization.personal")} />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={workspace.name}
        description={t("organization.yourRole", { role: t(`role.${workspace.role}`) })}
      />
      {permissions.canManageSettings && (
        <>
          <RenameForm />
          <SelfTraining />
        </>
      )}
      {permissions.canOwnOrganization ? (
        <>
          <TransferOwnership />
          <CloseOrganization />
        </>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{t("organization.leaveTitle")}</h2>
            </CardTitle>
            <CardDescription>
              {t(
                workspace.role === "admin" ? "organization.leaveAdmin" : "organization.leaveMember",
              )}
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}

function RenameForm() {
  const { t } = useI18n();
  const { workspace } = useWorkspace();
  const update = useUpdateOrganization();
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    values: { name: workspace.name },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("organization.rename")}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          noValidate
          onSubmit={handleSubmit(({ name }) => update.mutate({ name }))}
        >
          <FormField
            id="organization-name"
            label="organization.name"
            error={errors.name}
            {...register("name")}
          />
          {update.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(update.error, t)}
            </p>
          )}
          {update.isSuccess && !isDirty && (
            <p role="status" className="text-sm text-muted-foreground">
              {t("profile.saved")}
            </p>
          )}
          <Button type="submit" disabled={!isDirty || update.isPending}>
            {t(update.isPending ? "auth.saving" : "profile.save")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function SelfTraining() {
  const { t } = useI18n();
  const { workspace } = useWorkspace();
  const update = useUpdateOrganization();

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("organization.selfTraining")}</h2>
        </CardTitle>
        <CardDescription>{t("organization.selfTrainingBody")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Label className="flex items-center gap-3 font-normal">
          <Checkbox
            checked={workspace.personal_features_enabled}
            disabled={update.isPending}
            onCheckedChange={(isEnabled) => update.mutate({ personal_features_enabled: isEnabled })}
          />
          {t("organization.selfTrainingAllow")}
        </Label>
        {update.isError && (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(update.error, t)}
          </p>
        )}
        {update.isSuccess && (
          <p role="status" className="text-sm text-muted-foreground">
            {t("profile.saved")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
