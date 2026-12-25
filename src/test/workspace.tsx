import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { vi } from "vitest";
import { I18nProvider } from "@/lib/i18n/provider";
import type { Workspace } from "@/lib/workspace/permissions";
import { WorkspaceProvider } from "@/lib/workspace/provider";

export const PERSONAL_WORKSPACE: Workspace = {
  id: "w",
  kind: "personal",
  name: "Personal",
  role: "owner",
  owner_user_id: "user",
  personal_features_enabled: true,
  retention_days: null,
  created_at: "2026-12-01T10:00:00Z",
};

/** An answer, or null for a route that the Backend does not have. */
export type Routes = (request: string, body: unknown) => unknown;

/** Renders a part of a page of a workspace. `routes` gets, for example, "PUT /billing/seats". */
export function renderInWorkspace(
  element: ReactElement,
  { routes, workspace = {} }: { routes: Routes; workspace?: Partial<Workspace> },
) {
  const requests: string[] = [];
  const prefix = "http://localhost/api/v1/workspaces/w";
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = `${init?.method ?? "GET"} ${String(input).replace(prefix, "")}`;
    requests.push(request);
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    const answer = routes(request, body);
    if (answer instanceof Response) return answer;
    return answer === null
      ? Response.json({ code: "NOT_FOUND", detail: "Not Found" }, { status: 404 })
      : Response.json(answer);
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <I18nProvider>
        <WorkspaceProvider workspace={{ ...PERSONAL_WORKSPACE, ...workspace }}>
          {element}
        </WorkspaceProvider>
      </I18nProvider>
    </QueryClientProvider>,
  );
  return { requests, client };
}
