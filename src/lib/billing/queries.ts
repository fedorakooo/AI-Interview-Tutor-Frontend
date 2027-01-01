"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { paymentsApi } from "@/lib/api/payments";
import type { Entitlements } from "@/lib/api/workspaces";
import { queryKeys } from "@/lib/query-keys";
import { useRefreshLostAccess } from "@/lib/workspace/organization";
import { useWorkspace } from "@/lib/workspace/provider";
import { useEntitlements } from "@/lib/workspace/queries";
import { checkoutReturn, type CheckoutReturn } from "./checkout-return";
import { checkPaymentPage, openPaymentPage } from "./payment-page";

const keys = queryKeys.workspace;
const MAX_WAIT_MS = 2 * 60_000;

export function useOffers() {
  const { workspace, permissions } = useWorkspace();
  const { data: entitlements } = useEntitlements();
  return useQuery({
    queryKey: keys.offers(workspace.id),
    queryFn: () => paymentsApi.getOffers(workspace.id),
    enabled: permissions.canManagePayments && entitlements?.is_unlimited === false,
  });
}

/** A refusal often means that the plan on the screen is out of date. */
function useRefreshAfterRefusal() {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  const refreshLostAccess = useRefreshLostAccess();
  return (error: unknown) => {
    refreshLostAccess(error);
    void queryClient.invalidateQueries({ queryKey: keys.entitlements(workspace.id) });
  };
}

function useOpenPage<Input>(
  kind: CheckoutReturn["kind"],
  createPage: (workspaceId: string, input: Input) => Promise<{ url: string }>,
) {
  const { workspace } = useWorkspace();
  const { data: entitlements } = useEntitlements();
  const mutation = useMutation({
    mutationFn: async (input: Input) =>
      checkPaymentPage((await createPage(workspace.id, input)).url),
    onSuccess: (url) => {
      const knownPacks = entitlements?.packs.map((pack) => pack.purchased_at) ?? [];
      checkoutReturn.save({ workspaceId: workspace.id, kind, knownPacks });
      openPaymentPage(url);
    },
    onError: useRefreshAfterRefusal(),
  });

  const { reset } = mutation;
  useEffect(() => {
    // The browser can bring this page back as it was, and then its buttons must work again.
    const handleShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset();
    };
    window.addEventListener("pageshow", handleShow);
    return () => window.removeEventListener("pageshow", handleShow);
  }, [reset]);

  return { ...mutation, isOpening: mutation.isPending || mutation.isSuccess };
}

export function usePlanCheckout() {
  return useOpenPage("plan", paymentsApi.createCheckout);
}

export function usePackCheckout() {
  return useOpenPage("pack", paymentsApi.createPackCheckout);
}

export function usePaymentPortal() {
  return useOpenPage<void>("portal", paymentsApi.createPortalLink);
}

function useSubscriptionMutation<Input, Result>(
  change: (workspaceId: string, input: Input) => Promise<Result>,
) {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Input) => change(workspace.id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.entitlements(workspace.id) }),
    onError: useRefreshAfterRefusal(),
  });
}

export function useChangeSeats() {
  return useSubscriptionMutation(async (workspaceId, seats: number) => {
    const change = await paymentsApi.changeSeats(workspaceId, seats);
    return { ...change, pay_url: change.pay_url && checkPaymentPage(change.pay_url) };
  });
}

export function useCancelPendingSeats() {
  return useSubscriptionMutation<void, unknown>(paymentsApi.cancelPendingSeats);
}

export function useSetRenewal() {
  return useSubscriptionMutation((workspaceId, renews: boolean) =>
    renews ? paymentsApi.resume(workspaceId) : paymentsApi.cancel(workspaceId),
  );
}

export type Confirmation = "idle" | "waiting" | "confirmed" | "late";

/**
 * The payment provider confirms every change a little later, so the entitlements are read again until they show it.
 * Nothing is assumed before that. Pass null when nothing is expected.
 */
export function useConfirmation(isVisible: ((entitlements: Entitlements) => boolean) | null) {
  const [isLate, setIsLate] = useState(false);
  const isExpected = isVisible !== null;
  const { data } = useEntitlements({ until: isLate ? null : isVisible });
  const isConfirmed = !!data && !!isVisible?.(data);
  const isWaiting = isExpected && !isConfirmed && !isLate;

  useEffect(() => {
    if (!isWaiting) return;
    const timer = setTimeout(() => setIsLate(true), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, [isWaiting]);

  let status: Confirmation = "waiting";
  if (!isExpected) status = "idle";
  else if (isConfirmed) status = "confirmed";
  else if (isLate) status = "late";
  return { status, waitAgain: () => setIsLate(false) };
}
