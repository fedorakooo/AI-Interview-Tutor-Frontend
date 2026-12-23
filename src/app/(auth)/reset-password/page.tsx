import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordConfirmForm } from "@/components/auth/reset-password-confirm-form";
import { ResetPasswordRequestForm } from "@/components/auth/reset-password-request-form";

type Props = { searchParams: Promise<{ token?: string | string[] }> };

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams;

  if (typeof token !== "string") {
    return (
      <AuthCard title="auth.resetPassword" description="auth.resetHint">
        <ResetPasswordRequestForm />
      </AuthCard>
    );
  }
  return (
    <AuthCard title="auth.newPasswordTitle" description="auth.newPasswordHint">
      <ResetPasswordConfirmForm token={token} />
    </AuthCard>
  );
}
