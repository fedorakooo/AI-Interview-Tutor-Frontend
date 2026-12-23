"use client";

import { useI18n } from "@/lib/i18n/provider";

/** Only the address that got the invitation can accept it, so a person must know this before the form. */
export function InvitationNotice({ target }: { target: string }) {
  const { t } = useI18n();
  if (!target.startsWith("/workspace-invitation?")) return null;
  return (
    <p role="note" className="rounded-lg border p-3 text-sm">
      {t("invitation.signInFirst")}
    </p>
  );
}
