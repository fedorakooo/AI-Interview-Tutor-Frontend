import { notFound } from "next/navigation";
import { extensionPages } from "@/extension/pages";
import { matchExtensionPage } from "@/lib/extension/match";

type Props = { params: Promise<{ path: string[] }> };

/** The pages of the extension. The routes of this repository are more exact, so they always win. */
export default async function ExtensionPageRoute({ params }: Props) {
  const { path } = await params;
  const found = matchExtensionPage(extensionPages, path.map(decodeURIComponent));
  if (!found) notFound();
  const { component: Page } = found.page;
  return <Page params={found.params} />;
}
