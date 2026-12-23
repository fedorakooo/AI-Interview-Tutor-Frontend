"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/auth";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import {
  resetPasswordRequestSchema,
  type ResetPasswordRequestValues,
} from "@/lib/validations/auth";

export function ResetPasswordRequestForm() {
  const { t } = useI18n();
  const [submitted, setSubmitted] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordRequestValues>({
    resolver: zodResolver(resetPasswordRequestSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ResetPasswordRequestValues) => {
    setFailure(null);
    try {
      await authApi.requestPasswordReset(values.email);
      setSubmitted(true);
    } catch (error) {
      setFailure(error);
    }
  };

  const signInLink = (
    <Link href="/login" className="text-sm text-primary underline-offset-4 hover:underline">
      {t("auth.backToSignIn")}
    </Link>
  );

  if (submitted) {
    return (
      <div className="space-y-4 text-center">
        <p role="status" className="text-sm text-muted-foreground">
          {t("auth.resetSent")}
        </p>
        {signInLink}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-center" noValidate>
      <div className="text-left">
        <FormField
          id="email"
          label="auth.email"
          type="email"
          autoComplete="email"
          error={errors.email}
          {...register("email")}
        />
      </div>
      {failure !== null && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(failure, t)}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {t(isSubmitting ? "auth.sending" : "auth.sendReset")}
      </Button>
      {signInLink}
    </form>
  );
}
