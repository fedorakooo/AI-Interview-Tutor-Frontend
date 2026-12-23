"use client";

import { useMutation } from "@tanstack/react-query";
import { MailWarning } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/auth";
import { useAuth } from "@/lib/hooks/use-auth";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";

/** The trial interview waits for a verified email, so the way to get the letter is on every page. */
export function EmailVerificationBanner() {
  const { user, reload } = useAuth();
  const { t } = useI18n();
  const request = useMutation({ mutationFn: authApi.requestEmailVerification });

  if (!user || user.is_email_verified) return null;

  return (
    <Alert>
      <MailWarning />
      <AlertTitle>{t("verify.bannerTitle")}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p role="status">
          {request.isSuccess ? t("verify.sent", { email: user.email }) : t("verify.bannerBody")}
        </p>
        {request.isError && (
          <p role="alert" className="text-destructive">
            {errorMessage(request.error, t)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={request.isPending} onClick={() => request.mutate()}>
            {t(request.isSuccess ? "verify.sendAgain" : "verify.send")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => void reload()}>
            {t("verify.alreadyDone")}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
