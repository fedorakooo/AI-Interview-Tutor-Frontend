"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { InvitationNotice } from "@/components/auth/invitation-notice";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { loginPath, safeRedirect } from "@/lib/auth/redirect";
import { useAuth } from "@/lib/hooks/use-auth";
import { useRedirectSignedIn } from "@/lib/hooks/use-redirect-signed-in";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { signupSchema, type SignupFormValues } from "@/lib/validations/auth";

export function SignupForm() {
  const router = useRouter();
  // An invitation sends a new person here, and the way back to it must survive.
  const target = safeRedirect(useSearchParams().get("redirect"));
  const { signup } = useAuth();
  const { t } = useI18n();
  const [failure, setFailure] = useState<unknown>(null);
  useRedirectSignedIn(target);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      first_name: "",
      second_name: "",
      username: "",
      phone_number: "",
      password: "",
      email: "",
    },
  });

  const onSubmit = async (values: SignupFormValues) => {
    setFailure(null);
    try {
      await signup(values);
      router.push(target);
    } catch (error) {
      setFailure(error);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <InvitationNotice target={target} />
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
      <FormField
        id="username"
        label="auth.username"
        autoComplete="username"
        error={errors.username}
        {...register("username")}
      />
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
      <FormField
        id="password"
        label="auth.password"
        type="password"
        autoComplete="new-password"
        error={errors.password}
        {...register("password")}
      />

      {failure !== null && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(failure, t)}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {t(isSubmitting ? "auth.creating" : "auth.create")}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {t("auth.haveAccount")}{" "}
        <Link href={loginPath(target)} className="text-primary underline-offset-4 hover:underline">
          {t("auth.signIn")}
        </Link>
      </p>
    </form>
  );
}
