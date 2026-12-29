// @vitest-environment node
import { ESLint } from "eslint";
import { expect, it } from "vitest";
import { core } from "./core";

it("takes only the routes, the methods and the fields of the contract", () => {
  // Never called: `make typecheck` fails here as soon as the client accepts one of these.
  const calls = [
    // @ts-expect-error The contract has no such route.
    () => core.get("/api/v1/admin/ops/feature-flags"),
    // @ts-expect-error The route has no such method.
    () => core.delete("/api/v1/workspaces"),
    // @ts-expect-error The form has another field.
    () => core.post("/api/v1/auth/reset-password", { form: { mail: "a@example.com" } }),
  ];
  expect(calls).toHaveLength(3);
});

const lint = async (code: string, filePath: string) => {
  const [result] = await new ESLint().lintText(code, { filePath });
  return result?.messages.map(({ ruleId }) => ruleId);
};

it("cannot be bypassed", { timeout: 120_000 }, async () => {
  const request = 'await apiRequest("/api/v1/missing");\nexport {};\n';
  for (const [file, from] of [
    ["src/lib/api/example.ts", "./client"],
    ["src/lib/workspace/example.ts", "../api/client"],
    ["src/components/example.tsx", "@/lib/api/client"],
  ] as const) {
    expect(await lint(`import { apiRequest } from "${from}";\n${request}`, file)).toEqual([
      "no-restricted-imports",
    ]);
  }
  expect(await lint('void fetch("/api/v1/missing");\n', "src/components/example.tsx")).toEqual([
    "no-restricted-globals",
  ]);
});
