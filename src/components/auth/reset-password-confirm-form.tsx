"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { authApi } from "@/lib/api/auth";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import {
  resetPasswordConfirmSchema,
  type ResetPasswordConfirmValues,
} from "@/lib/validations/auth";

export function ResetPasswordConfirmForm({ token }: { token: string }) {
  const { t } = useI18n();
  const [success, setSuccess] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordConfirmValues>({
    resolver: zodResolver(resetPasswordConfirmSchema),
    defaultValues: { new_password: "", confirm_password: "" },
  });

  const onSubmit = async (values: ResetPasswordConfirmValues) => {
    setFailure(null);
    try {
      await authApi.confirmPasswordReset(token, values.new_password);
      setSuccess(true);
    } catch (error) {
      setFailure(error);
    }
  };

  if (success) {
    return (
      <div className="space-y-4 text-center">
        <p role="status" className="text-sm text-muted-foreground">
          {t("auth.resetDone")}
        </p>
        <Link href="/login" className={buttonVariants()}>
          {t("auth.signIn")}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField
        id="new_password"
        label="auth.newPassword"
        type="password"
        autoComplete="new-password"
        error={errors.new_password}
        {...register("new_password")}
      />
      <FormField
        id="confirm_password"
        label="auth.confirmPassword"
        type="password"
        autoComplete="new-password"
        error={errors.confirm_password}
        {...register("confirm_password")}
      />
      {failure !== null && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(failure, t)}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {t(isSubmitting ? "auth.saving" : "auth.resetPassword")}
      </Button>
    </form>
  );
}
