import { expect, it } from "vitest";
import { workspacePaths } from "@/lib/workspace/paths";
import { readSetupRequest } from "./setup-request";

const read = (path: string) =>
  readSetupRequest(Object.fromEntries(new URL(path, "http://site.test").searchParams));

it("understands the links of this site", () => {
  const paths = workspacePaths("w");
  expect(read(paths.adaptiveInterview).source).toBe("adaptive");
  expect(read(paths.recheck({ template: "t", level: "senior", language: "ru" }))).toEqual({
    source: undefined,
    templateId: "t",
    options: { level: "senior", language: "ru" },
  });
});

it("ignores unknown values", () => {
  expect(readSetupRequest({ source: "x", level: "expert", language: "ru", template: ["a"] })).toEqual({
    source: undefined,
    templateId: undefined,
    options: undefined,
  });
});
