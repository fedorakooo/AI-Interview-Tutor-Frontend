"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AppError } from "@/lib/api/client";
import { HOME_PATH } from "@/lib/auth/redirect";
import { useAuth } from "@/lib/hooks/use-auth";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { useAcceptInvitation } from "@/lib/workspace/organization";

/** The page of the email. Without a session, the login comes first and leads back here. */
export function Invitation({ token }: { token: string | undefined }) {
  const { t } = useI18n();
  const { user, switchAccount } = useAuth();
  const accept = useAcceptInvitation();
  const address = `${usePathname()}?${useSearchParams()}`;
  const [isLeaving, setIsLeaving] = useState(false);

  const code = accept.error instanceof AppError ? accept.error.errorCode : undefined;
  // These answers stay the same for this link, so another try is useless.
  const isUseless =
    !token ||
    code === "INVITATION_NOT_FOUND" ||
    code === "INVITATION_EXPIRED" ||
    code === "INVITATION_NOT_PENDING" ||
    code === "ALREADY_MEMBER";

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>
          <h1>{t("invitation.title")}</h1>
        </CardTitle>
        <CardDescription>
          {t(token ? "invitation.body" : "error.INVITATION_NOT_FOUND")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {token && user && (
          <p className="text-sm">{t("invitation.signedInAs", { email: user.email })}</p>
        )}
        {token && user && !user.is_email_verified && (
          <p className="text-sm text-muted-foreground">{t("invitation.verifyFirst")}</p>
        )}
        {accept.isError && (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(accept.error, t)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {isUseless ? (
            <Link href={HOME_PATH} className={buttonVariants({ variant: "outline" })}>
              {t("invitation.openApp")}
            </Link>
          ) : (
            <>
              <Button
                disabled={accept.isPending || accept.isSuccess || isLeaving}
                onClick={() => accept.mutate(token)}
              >
                {t("invitation.accept")}
              </Button>
              <Button
                variant="outline"
                disabled={accept.isPending || accept.isSuccess || isLeaving}
                onClick={() => {
                  setIsLeaving(true);
                  void switchAccount(address);
                }}
              >
                {t("invitation.otherAccount")}
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
