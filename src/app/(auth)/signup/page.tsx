import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/signup-form";
import { Skeleton } from "@/components/ui/skeleton";

export default function SignupPage() {
  return (
    <AuthCard title="auth.create" description="auth.createHint">
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <SignupForm />
      </Suspense>
    </AuthCard>
  );
}
