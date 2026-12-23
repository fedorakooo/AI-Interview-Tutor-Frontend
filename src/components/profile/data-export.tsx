"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { userApi } from "@/lib/api/user";
import { env } from "@/lib/env";
import { formatDateTime } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { queryKeys } from "@/lib/query-keys";
import { errorMessage } from "@/lib/utils/error-message";

const POLL_MS = 4_000;

export function DataExport() {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const { data, error } = useQuery({
    queryKey: queryKeys.user.dataExport,
    queryFn: userApi.getDataExport,
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data?.status === "pending" ? POLL_MS : false,
  });
  const request = useMutation({
    mutationFn: userApi.requestDataExport,
    onSuccess: (created) =>
      queryClient.setQueryData(queryKeys.user.dataExport, created),
  });
  const download = useMutation({
    mutationFn: userApi.createDataExportLink,
    onSuccess: ({ path }) =>
      window.location.assign(`${env.NEXT_PUBLIC_API_BASE_URL}${path}`),
    // The copy lives for one day, so it can be gone since the page was opened.
    onError: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.user.dataExport }),
  });
  const failure = download.error ?? request.error ?? error;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("export.title")}</h2>
        </CardTitle>
        <CardDescription>{t("export.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p role="status" className="text-sm text-muted-foreground empty:hidden">
          {data?.status === "pending" && t("export.pending")}
          {data?.status === "failed" && t("export.failed")}
          {data?.status === "ready" &&
            data.expires_at &&
            t("export.ready", {
              date: formatDateTime(data.expires_at, locale),
            })}
        </p>
        {failure && (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(failure, t)}
          </p>
        )}
        {data?.status === "ready" ? (
          <Button
            disabled={download.isPending}
            onClick={() => download.mutate()}
          >
            {t("export.download")}
          </Button>
        ) : (
          <Button
            variant="outline"
            disabled={
              data === undefined ||
              data?.status === "pending" ||
              request.isPending
            }
            onClick={() => request.mutate()}
          >
            {t("export.request")}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
