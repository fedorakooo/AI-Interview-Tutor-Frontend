import Link from "next/link";
import { LocaleToggle } from "@/lib/i18n/locale-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-xl font-semibold tracking-tight">
            AI Interview Tutor
          </Link>
          <LocaleToggle />
        </div>
        {children}
      </div>
    </main>
  );
}
