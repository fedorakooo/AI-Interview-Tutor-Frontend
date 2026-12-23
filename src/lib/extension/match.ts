import type { ExtensionPage } from "./types";

/** Find the page for the parts of an address. The first match wins. */
export function matchExtensionPage(
  pages: ExtensionPage[],
  segments: string[],
): { page: ExtensionPage; params: Record<string, string> } | null {
  for (const page of pages) {
    const pattern = page.path.split("/");
    if (pattern.length !== segments.length) continue;
    const params: Record<string, string> = {};
    const isMatch = pattern.every((part, index) => {
      const segment = segments[index] ?? "";
      if (!part.startsWith(":")) return part === segment;
      params[part.slice(1)] = segment;
      return true;
    });
    if (isMatch) return { page, params };
  }
  return null;
}
