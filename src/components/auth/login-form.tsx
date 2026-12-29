"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { InvitationNotice } from "@/components/auth/invitation-notice";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { safeRedirect } from "@/lib/auth/redirect";
import { useAuth } from "@/lib/hooks/use-auth";
import { useRedirectSignedIn } from "@/lib/hooks/use-redirect-signed-in";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { loginSchema, type LoginFormValues } from "@/lib/validations/auth";

export function LoginForm() {
  const router = useRouter();
  const target = safeRedirect(useSearchParams().get("redirect"));
  const { login } = useAuth();
  const { t } = useI18n();
  const [failure, setFailure] = useState<unknown>(null);
  const [recovering, setRecovering] = useState(false);
  useRedirectSignedIn(target);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    shouldUnregister: true,
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setFailure(null);
    try {
      await login(values);
      router.push(target);
    } catch (error) {
      setFailure(error);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <InvitationNotice target={target} />
      <FormField
        id="username"
        label="auth.username"
        autoComplete="username"
        error={errors.username}
        {...register("username")}
      />
      <FormField
        id="password"
        label="auth.password"
        type="password"
        autoComplete="current-password"
        error={errors.password}
        {...register("password")}
      />
      {recovering ? (
        <FormField
          key="recovery"
          id="recovery_code"
          label="auth.recoveryCode"
          type="password"
          autoComplete="one-time-code"
          error={errors.recovery_code}
          {...register("recovery_code")}
        />
      ) : (
        <FormField
          key="totp"
          id="totp_code"
          label="auth.optionalCode"
          inputMode="numeric"
          autoComplete="one-time-code"
          error={errors.totp_code}
          {...register("totp_code")}
        />
      )}
      <Button
        type="button"
        variant="link"
        disabled={isSubmitting}
        className="h-auto p-0"
        onClick={() => {
          setFailure(null);
          setRecovering(!recovering);
        }}
      >
        {t(recovering ? "auth.useAuthenticator" : "auth.useRecovery")}
      </Button>
      {recovering && <p className="text-sm text-muted-foreground">{t("auth.recoveryHint")}</p>}

      {failure !== null && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(failure, t)}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {t(isSubmitting ? "auth.signingIn" : "auth.signIn")}
      </Button>

      <p className="text-center text-sm">
        <Link
          href="/reset-password"
          className="text-muted-foreground underline-offset-4 hover:underline"
        >
          {t("auth.forgot")}
        </Link>
      </p>
      <p className="text-center text-sm text-muted-foreground">
        {t("auth.noAccount")}{" "}
        <Link
          href={`/signup?${new URLSearchParams({ redirect: target })}`}
          className="text-primary underline-offset-4 hover:underline"
        >
          {t("auth.signUp")}
        </Link>
      </p>
    </form>
  );
}
