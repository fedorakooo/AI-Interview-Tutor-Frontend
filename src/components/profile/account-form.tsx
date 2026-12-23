"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { userApi, type User } from "@/lib/api/user";
import { useI18n } from "@/lib/i18n/provider";
import { queryKeys } from "@/lib/query-keys";
import { errorMessage } from "@/lib/utils/error-message";
import { profileSchema, type ProfileFormValues } from "@/lib/validations/auth";

export function AccountForm({ user }: { user: User }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const update = useMutation({
    mutationFn: userApi.updateMe,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.user.me }),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      first_name: user.first_name,
      second_name: user.second_name,
      email: user.email,
      phone_number: user.phone_number,
    },
  });

  return (
    <form
      onSubmit={handleSubmit((values) => update.mutate(values))}
      className="space-y-4"
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="first_name"
          label="auth.firstName"
          autoComplete="given-name"
          error={errors.first_name}
          {...register("first_name")}
        />
        <FormField
          id="second_name"
          label="auth.lastName"
          autoComplete="family-name"
          error={errors.second_name}
          {...register("second_name")}
        />
      </div>
      <FormField id="username" label="auth.username" value={user.username} disabled readOnly />
      <FormField
        id="email"
        label="auth.email"
        type="email"
        autoComplete="email"
        error={errors.email}
        {...register("email")}
      />
      <FormField
        id="phone_number"
        label="auth.phone"
        type="tel"
        autoComplete="tel"
        error={errors.phone_number}
        {...register("phone_number")}
      />
      {update.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(update.error, t)}
        </p>
      )}
      {update.isSuccess && !isDirty && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("profile.saved")}
        </p>
      )}
      <Button type="submit" disabled={!isDirty || update.isPending}>
        {t(update.isPending ? "auth.saving" : "profile.save")}
      </Button>
    </form>
  );
}
