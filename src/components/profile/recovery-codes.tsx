"use client";

import { focusManager } from "@tanstack/react-query";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

function downloadCodes(codes: string[]) {
  const file = new Blob([codes.join("\n") + "\n"], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "interview-tutor-recovery-codes.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

export function RecoveryCodes({ codes, onSaved }: { codes: string[]; onSaved: () => void }) {
  const { t } = useI18n();

  useEffect(() => {
    // Background requests can redirect to login after the session ends. These codes are shown only once.
    focusManager.setFocused(false);
    return () => focusManager.setFocused(undefined);
  }, []);

  return (
    <div className="space-y-4">
      <h3 className="font-medium" role="status">
        {t("mfa.recovery")}
      </h3>
      <p className="text-sm text-muted-foreground">{t("mfa.saveCodes")}</p>
      <ul
        aria-label={t("mfa.recovery")}
        className="grid gap-2 rounded-md bg-muted p-3 text-xs sm:grid-cols-2"
        dir="ltr"
      >
        {codes.map((code, index) => (
          <li key={index}>
            <code className="select-all break-all">{code}</code>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => downloadCodes(codes)}>
          {t("mfa.download")}
        </Button>
        <Button type="button" onClick={onSaved}>
          {t("mfa.saved")}
        </Button>
      </div>
    </div>
  );
}
