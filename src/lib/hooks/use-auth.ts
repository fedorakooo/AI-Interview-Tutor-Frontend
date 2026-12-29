"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { authApi } from "@/lib/api/auth";
import { AppError } from "@/lib/api/client";
import { refreshAccessToken } from "@/lib/auth/session";
import type { CoreSchemas } from "@/lib/api/core";
import { userApi } from "@/lib/api/user";
import { decodeAccessToken, isPlatformAdmin } from "@/lib/auth/jwt";
import { HOME_PATH, LOGIN_PATH, loginPath } from "@/lib/auth/redirect";
import { tokenStore } from "@/lib/auth/token-store";
import { queryKeys } from "@/lib/query-keys";

const USER_BLOCKED = "USER_BLOCKED";

/** Where a person who has just logged out goes. Otherwise the login would lead the next person to the same page. */
let exitPath: string | null = null;
const forgetExit = () => {
  exitPath = null;
};

export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isBlocked, setIsBlocked] = useState(false);

  const accessToken = useSyncExternalStore(
    tokenStore.subscribe,
    tokenStore.getAccessToken,
    tokenStore.getServerSnapshot,
  );
  const hasToken = !!accessToken;

  const userQuery = useQuery({
    queryKey: queryKeys.user.me,
    queryFn: async () => {
      const session = tokenStore.sessionSignal();
      try {
        return await userApi.getMe();
      } catch (error) {
        if (!tokenStore.isCurrent(session)) throw error;
        if (error instanceof AppError && error.errorCode === USER_BLOCKED) {
          setIsBlocked(true);
        } else if (error instanceof AppError && error.status === 401) {
          tokenStore.clear();
        }
        throw error;
      }
    },
    enabled: hasToken,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    gcTime: 0,
    onMutate: () => queryClient.removeQueries(),
    onSuccess: forgetExit,
  });

  const signupMutation = useMutation({
    mutationFn: async (data: CoreSchemas["UserCreateRequest"]) => {
      await authApi.signup(data);
      queryClient.removeQueries();
      return authApi.login(data);
    },
    onSuccess: forgetExit,
  });

  const endSession = useCallback(
    async (destination: string) => {
      exitPath = destination;
      await authApi.logout();
      setIsBlocked(false);
      queryClient.clear();
      router.push(destination);
    },
    [queryClient, router],
  );

  const logout = useCallback(() => endSession(LOGIN_PATH), [endSession]);
  const switchAccount = useCallback(
    (target: string) => endSession(loginPath(target)),
    [endSession],
  );

  const claims = accessToken ? decodeAccessToken(accessToken) : null;

  return {
    user: userQuery.data,
    hasToken,
    isAuthenticated: hasToken && !!userQuery.data,
    isAdmin: isPlatformAdmin(claims?.role),
    isBlocked: isBlocked || claims?.is_blocked === true,
    login: loginMutation.mutateAsync,
    signup: signupMutation.mutateAsync,
    logout,
    switchAccount,
    isLoading:
      (hasToken && userQuery.isLoading) || loginMutation.isPending || signupMutation.isPending,
    error: hasToken ? userQuery.error : null,
    reload: userQuery.refetch,
  };
}

/** The cookie can open the session of another person than the one whose data this tab has loaded. */
export function useCacheOfOnePerson(): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    const readPerson = () => decodeAccessToken(tokenStore.getAccessToken() ?? "")?.id;
    let person = readPerson();
    return tokenStore.subscribe(() => {
      const next = readPerson();
      if (!next || next === person) return;
      if (person) queryClient.removeQueries();
      person = next;
    });
  }, [queryClient]);
}

/** Another tab has logged out or signed in, so nothing of this page may stay. */
export function useSessionEnd(): void {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      tokenStore.subscribeToEnd((reason) => {
        exitPath = reason === "signed_out" ? LOGIN_PATH : HOME_PATH;
        queryClient.clear();
        // A full load also drops the forms and the open connections.
        window.location.replace(exitPath);
      }),
    [queryClient],
  );
}

/** For the pages behind the login. A new tab has no access token, so the refresh cookie is tried first. */
export function useRequiredAuth() {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isRestored, setIsRestored] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    const restoring = tokenStore.hasTokens() ? Promise.resolve(null) : refreshAccessToken();
    void restoring.finally(() => {
      if (isCurrent) setIsRestored(true);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  const isSignedOut = isRestored && !auth.hasToken;
  useEffect(() => {
    if (isSignedOut) router.replace(exitPath ?? loginPath(`${pathname}${window.location.search}`));
  }, [isSignedOut, pathname, router]);

  return { ...auth, isLoading: !isRestored || auth.isLoading };
}
