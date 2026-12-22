import { AuthCard } from "@/components/auth/auth-card";
import { VerifyEmail } from "@/components/auth/verify-email";

type Props = { searchParams: Promise<{ token?: string | string[] }> };

export default async function VerifyEmailPage({ searchParams }: Props) {
  const { token } = await searchParams;
  return (
    <AuthCard title="verify.title" description="verify.hint">
      <VerifyEmail token={typeof token === "string" ? token : undefined} />
    </AuthCard>
  );
}
