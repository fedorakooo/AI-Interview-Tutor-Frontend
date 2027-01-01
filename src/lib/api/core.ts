import type { components, paths } from "@/lib/contracts/platform-core";
import { apiRequest } from "./client";

export type CoreSchemas = components["schemas"];

type Method = "get" | "post" | "put" | "patch" | "delete";
type PathsWith<M extends Method> = {
  [P in keyof paths]: paths[P][M] extends object ? P : never;
}[keyof paths];
type Operation<P extends keyof paths, M extends Method> = NonNullable<paths[P][M]>;
type Parameters<O, Kind extends string> = O extends { parameters: { [K in Kind]: infer V } }
  ? V
  : undefined;
type JsonBody<O> = O extends { requestBody: { content: { "application/json": infer B } } }
  ? B
  : undefined;
type Success<O> = O extends { responses: infer R }
  ? {
      [S in keyof R]: S extends 200 | 201 | 202
        ? R[S] extends { content: { "application/json": infer B } }
          ? B
          : never
        : never;
    }[keyof R]
  : never;

type Result<O> = [Success<O>] extends [never] ? void : Success<O>;

type WithRequired<Key extends string, Value> = [Value] extends [undefined]
  ? { [K in Key]?: undefined }
  : { [K in Key]: Value };

type IdempotencyKey<O> = O extends { parameters: { header: { "Idempotency-Key": infer K } } }
  ? K
  : undefined;
type FileBody<O> = O extends { requestBody: { content: { "multipart/form-data": unknown } } }
  ? FormData
  : undefined;
type FormBody<O> = O extends {
  requestBody: { content: { "application/x-www-form-urlencoded": infer B } };
}
  ? B
  : undefined;

type QueryOptions<O> = O extends { parameters: infer P } ? Pick<P, "query" & keyof P> : never;

type CoreOptions<O> = QueryOptions<O> &
  WithRequired<"path", Parameters<O, "path">> &
  WithRequired<"body", JsonBody<O>> &
  WithRequired<"idempotencyKey", IdempotencyKey<O>> &
  WithRequired<"file", FileBody<O>> &
  WithRequired<"form", FormBody<O>> & {
    auth?: boolean;
  };
type Arguments<O> = object extends CoreOptions<O> ? [options?: CoreOptions<O>] : [options: CoreOptions<O>];

export function buildPath(
  template: string,
  path: Record<string, string> | undefined,
  query: Record<string, unknown> | undefined,
): string {
  const filled = template.replace(/\{(\w+)\}/g, (_, name: string) =>
    encodeURIComponent(path?.[name] ?? ""),
  );
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== null) search.append(name, String(item));
    }
  }
  return search.size > 0 ? `${filled}?${search}` : filled;
}

function request<M extends Method>(method: M) {
  return <P extends PathsWith<M>>(
    template: P,
    ...[options]: Arguments<Operation<P, M>>
  ): Promise<Result<Operation<P, M>>> => {
    const { path, query, body, file, form, idempotencyKey, auth } = (options ?? {}) as {
      path?: Record<string, string>;
      query?: Record<string, unknown>;
      body?: unknown;
      file?: FormData;
      form?: Record<string, string>;
      idempotencyKey?: string;
      auth?: boolean;
    };
    return apiRequest(buildPath(template, path, query), {
      method: method.toUpperCase(),
      body: file ?? body,
      form,
      auth,
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
    });
  };
}

export const WORKSPACE = "/api/v1/workspaces/{workspace_id}";

export const inWorkspace = (workspaceId: string) => ({ path: { workspace_id: workspaceId } });

/** Requests to Platform Core. A route or a field that the contract does not have fails the type check. */
export const core = {
  get: request("get"),
  post: request("post"),
  put: request("put"),
  patch: request("patch"),
  delete: request("delete"),
};
