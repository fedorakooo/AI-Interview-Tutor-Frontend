import { expect, it } from "vitest";
import { matchExtensionPage } from "./match";

const component = () => null;
const pages = [
  { path: "samples", component },
  { path: "samples/new", component },
  { path: "samples/:sampleId", component },
];

it.each([
  [["samples"], "samples", {}],
  [["samples", "new"], "samples/new", {}],
  [["samples", "42"], "samples/:sampleId", { sampleId: "42" }],
])("finds the page of %j", (segments, path, params) => {
  const found = matchExtensionPage(pages, segments);
  expect(found?.page.path).toBe(path);
  expect(found?.params).toEqual(params);
});

it("finds nothing for an unknown address", () => {
  expect(matchExtensionPage(pages, ["samples", "42", "more"])).toBeNull();
  expect(matchExtensionPage([], ["samples"])).toBeNull();
});
