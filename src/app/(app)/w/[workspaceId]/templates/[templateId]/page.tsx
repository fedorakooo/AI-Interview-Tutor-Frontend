import { TemplateScreen } from "@/components/templates/template-screen";

type Props = { params: Promise<{ templateId: string }> };

export default async function TemplatePage({ params }: Props) {
  const { templateId } = await params;
  return <TemplateScreen key={templateId} templateId={templateId} />;
}
