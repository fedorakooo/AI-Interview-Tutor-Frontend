import { core, type CoreSchemas } from "./core";
import { isRouteMissing } from "./missing-route";

export type Offers = CoreSchemas["OffersResponse"];
export type PlanOffer = CoreSchemas["PlanOfferResponse"];
export type PackOffer = CoreSchemas["PackOfferResponse"];
export type Price = CoreSchemas["PriceResponse"];
export type Payment = CoreSchemas["PaymentResponse"];
export type Pack = CoreSchemas["PackResponse"];

const BILLING = "/api/v1/workspaces/{workspace_id}/billing";

const inWorkspace = (workspaceId: string) => ({ path: { workspace_id: workspaceId } });

export const paymentsApi = {
  /** A Backend without payments sells nothing, like the one whose payments are off. */
  offers: (workspaceId: string): Promise<Offers> =>
    core.get(`${BILLING}/offers`, inWorkspace(workspaceId)).catch((error: unknown) => {
      if (isRouteMissing(error)) return { plans: [], packs: [] };
      throw error;
    }),

  checkout: (workspaceId: string, body: CoreSchemas["PlanCheckoutRequest"]) =>
    core.post(`${BILLING}/checkout`, { ...inWorkspace(workspaceId), body }),

  packCheckout: (workspaceId: string, code: string) =>
    core.post(`${BILLING}/packs/checkout`, { ...inWorkspace(workspaceId), body: { code } }),

  portal: (workspaceId: string) => core.post(`${BILLING}/portal`, inWorkspace(workspaceId)),

  changeSeats: (workspaceId: string, seats: number) =>
    core.put(`${BILLING}/seats`, { ...inWorkspace(workspaceId), body: { seats } }),

  cancelPendingSeats: (workspaceId: string) =>
    core.delete(`${BILLING}/seats/pending`, inWorkspace(workspaceId)),

  cancel: (workspaceId: string) => core.put(`${BILLING}/cancellation`, inWorkspace(workspaceId)),

  resume: (workspaceId: string) =>
    core.delete(`${BILLING}/cancellation`, inWorkspace(workspaceId)),
};
