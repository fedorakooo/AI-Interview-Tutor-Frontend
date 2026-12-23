"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { HOME_PATH } from "@/lib/auth/redirect";
import { useAuth } from "@/lib/hooks/use-auth";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAdmin } = useAuth();

  useEffect(() => {
    if (!isAdmin) router.replace(HOME_PATH);
  }, [isAdmin, router]);

  return isAdmin ? children : null;
}
