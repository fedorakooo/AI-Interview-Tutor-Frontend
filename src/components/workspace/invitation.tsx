"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { workspacesApi } from "@/lib/api/workspaces";
import { useI18n } from "@/lib/i18n/provider";
import { queryKeys } from "@/lib/query-keys";
import { errorMessage } from "@/lib/utils/error-message";
import { workspacePaths } from "@/lib/workspace/paths";

export function Invitation({ token }: { token: string | undefined }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const accept = useMutation({
    mutationFn: workspacesApi.acceptInvitation,
    onSuccess: async (workspace) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces });
      router.replace(workspacePaths(workspace.id).home);
    },
  });

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>
          <h1>{t("invitation.title")}</h1>
        </CardTitle>
        <CardDescription>{t(token ? "invitation.body" : "error.INVITATION_NOT_FOUND")}</CardDescription>
      </CardHeader>
      {token && (
        <CardContent className="space-y-3">
          {accept.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(accept.error, t)}
            </p>
          )}
          <Button
            disabled={accept.isPending || accept.isSuccess}
            onClick={() => accept.mutate(token)}
          >
            {t("invitation.accept")}
          </Button>
        </CardContent>
      )}
    </Card>
  );
}
