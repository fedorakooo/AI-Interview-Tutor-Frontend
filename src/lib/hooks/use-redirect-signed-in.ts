"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { refreshAccessToken } from "@/lib/auth/session";

/** Skip the form when the refresh cookie still works. A token without the cookie would only bounce between two pages. */
export function useRedirectSignedIn(target: string): void {
  const router = useRouter();

  useEffect(() => {
    let isCurrent = true;
    void refreshAccessToken().then((token) => {
      if (token && isCurrent) router.replace(target);
    });
    return () => {
      isCurrent = false;
    };
  }, [router, target]);
}
