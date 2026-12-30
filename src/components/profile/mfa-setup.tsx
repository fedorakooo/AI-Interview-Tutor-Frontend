"use client";

import { focusManager } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState, type FormEvent } from "react";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AppError } from "@/lib/api/client";
import { mfaApi, type Enrollment } from "@/lib/api/mfa";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { authenticatorCode } from "@/lib/validations/auth";

const SETUP_LIFETIME_MS = 10 * 60 * 1000;
const submitLabels = {
  enroll: "mfa.enable",
  rebind: "mfa.confirmRebind",
  rotate: "mfa.replace",
} as const;

type Step =
  | { kind: "start" }
  | { kind: Enrollment; setup: Awaited<ReturnType<typeof mfaApi.start>> }
  | { kind: "rotate" }
  | { kind: "save"; codes: string[] }
  | { kind: "done" };

function downloadCodes(codes: string[]) {
  const file = new Blob([codes.join("\n") + "\n"], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "interview-tutor-recovery-codes.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

export function MfaSetup({ onEnabled }: { onEnabled: () => void | Promise<void> }) {
  const { t } = useI18n();
  // Keep the setup key and recovery codes out of the query cache and browser storage.
  const [step, setStep] = useState<Step>({ kind: "start" });
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<AppError | TranslationKey | null>(null);

  useEffect(() => {
    if (step.kind !== "enroll" && step.kind !== "rebind") return;
    const timer = setTimeout(() => {
      setStep({ kind: "start" });
      setFailure(step.kind === "rebind" ? "mfa.recoveryLogin" : "mfa.expired");
    }, SETUP_LIFETIME_MS);
    return () => clearTimeout(timer);
  }, [step]);

  const isSaving = step.kind === "save";
  useEffect(() => {
    if (!isSaving) return;
    // The new authenticator has ended this session on the server. A request in the background, for example after a look
    // into the password manager, would open the login page, and the codes are shown only once.
    focusManager.setFocused(false);
    return () => focusManager.setFocused(undefined);
  }, [isSaving]);

  function requireRecoveryLogin() {
    setStep({ kind: "start" });
    setFailure("mfa.recoveryLogin");
  }

  async function start(mode: Enrollment) {
    setFailure(null);
    setBusy(true);
    try {
      setStep({ kind: mode, setup: await mfaApi.start(mode) });
    } catch (error) {
      if (error instanceof AppError && mode === "rebind" && error.status === 403) {
        requireRecoveryLogin();
      } else if (error instanceof AppError && mode === "enroll" && error.status === 409) {
        setStep({ kind: "rotate" });
      } else {
        setFailure(error instanceof AppError ? error : "error.unknown");
      }
    } finally {
      setBusy(false);
    }
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step.kind !== "enroll" && step.kind !== "rebind" && step.kind !== "rotate") return;
    const code = authenticatorCode.safeParse(new FormData(event.currentTarget).get("code"));
    if (!code.success) return setFailure("validation.authenticatorCode");
    setFailure(null);
    setBusy(true);
    try {
      const codes =
        step.kind === "rotate"
          ? await mfaApi.regenerate(code.data)
          : await mfaApi.confirm(step.kind, code.data);
      setStep({ kind: "save", codes });
    } catch (error) {
      if (error instanceof AppError && step.kind === "rebind" && error.status === 403) {
        requireRecoveryLogin();
      } else if (error instanceof AppError && error.status === 400) {
        setStep({ kind: "start" });
        setFailure("mfa.expired");
      } else if (error instanceof AppError && error.status === 401) {
        setFailure("validation.authenticatorCode");
      } else {
        setFailure(error instanceof AppError ? error : "error.unknown");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("mfa.title")}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {step.kind === "save" ? (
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
              {step.codes.map((code, index) => (
                <li key={index}>
                  <code className="select-all break-all">{code}</code>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => downloadCodes(step.codes)}>
                {t("mfa.download")}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setStep({ kind: "done" });
                  void onEnabled();
                }}
              >
                {t("mfa.saved")}
              </Button>
            </div>
          </div>
        ) : step.kind === "done" ? (
          <p role="status">{t("mfa.enabled")}</p>
        ) : step.kind !== "start" ? (
          <form key={step.kind} onSubmit={confirm} className="space-y-4">
            {step.kind !== "rotate" ? (
              <>
                <p className="text-sm text-muted-foreground">
                  {t(step.kind === "rebind" ? "mfa.rebindHint" : "mfa.instructions")}
                </p>
                <QRCodeSVG
                  aria-label={t("mfa.qr")}
                  value={step.setup.otpauth_uri}
                  size={224}
                  marginSize={4}
                  className="mx-auto h-auto max-w-full rounded-md"
                />
                <code className="block select-all break-all rounded-md bg-muted p-3" dir="ltr">
                  {step.setup.secret}
                </code>
              </>
            ) : (
              <>
                <p role="status">{t("mfa.enabled")}</p>
                <p className="text-sm text-muted-foreground">{t("mfa.replaceHint")}</p>
              </>
            )}
            <FormField
              id="code"
              name="code"
              label="mfa.code"
              autoComplete="one-time-code"
              inputMode="numeric"
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>
                {t(submitLabels[step.kind])}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setStep({ kind: "start" });
                  setFailure(null);
                }}
              >
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => start("enroll")}>
              {t("mfa.start")}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => start("rebind")}>
              {t("mfa.rebind")}
            </Button>
          </div>
        )}
        {failure !== null && (
          <p role="alert" className="text-sm text-destructive">
            {failure instanceof AppError ? errorMessage(failure, t) : t(failure)}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
