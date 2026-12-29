"use client";

import { PageHeader } from "@/components/common/states";
import { AccountForm } from "@/components/profile/account-form";
import { DataExport } from "@/components/profile/data-export";
import { DeleteAccount } from "@/components/profile/delete-account";
import { MfaSetup } from "@/components/profile/mfa-setup";
import { SourceFormatSelect } from "@/components/report/source-format-select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/lib/hooks/use-auth";
import { useI18n } from "@/lib/i18n/provider";

export function ProfileScreen() {
  const { t } = useI18n();
  const { user, isAdmin, logout } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={t("profile.title")}
        description={t("profile.description")}
      />
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t("profile.account")}</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AccountForm user={user} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t("profile.preferences")}</h2>
          </CardTitle>
          <CardDescription>{t("profile.preferencesHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <SourceFormatSelect />
        </CardContent>
      </Card>
      {isAdmin && <MfaSetup key={user.id} onEnabled={logout} />}
      <DataExport />
      <DeleteAccount onDeleted={logout} />
    </div>
  );
}
