"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { authApi } from "@/lib/api/auth";
import { HOME_PATH } from "@/lib/auth/redirect";
import { useI18n } from "@/lib/i18n/provider";
import { queryKeys } from "@/lib/query-keys";
import { errorMessage } from "@/lib/utils/error-message";

/** The link works once, so it waits for a click: a scanner of an email client also opens addresses. */
export function VerifyEmail({ token }: { token: string | undefined }) {
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const confirm = useMutation({
    mutationFn: authApi.confirmEmail,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.user.me }),
  });

  if (confirm.isSuccess) {
    return (
      <div className="space-y-4">
        <p role="status" className="text-sm">
          {t("verify.done")}
        </p>
        <Link href={HOME_PATH} className={buttonVariants()}>
          {t("verify.continue")}
        </Link>
      </div>
    );
  }

  if (!token || confirm.isError) {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-sm text-destructive">
          {token ? errorMessage(confirm.error, t) : t("error.INVALID_LINK")}
        </p>
        <Link href={HOME_PATH} className={buttonVariants({ variant: "outline" })}>
          {t("verify.newLink")}
        </Link>
      </div>
    );
  }

  return (
    <Button disabled={confirm.isPending} onClick={() => confirm.mutate(token)}>
      {t("verify.confirm")}
    </Button>
  );
}
