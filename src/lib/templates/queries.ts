"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { CoreSchemas } from "@/lib/api/core";
import { templatesApi, type Template, type TemplateContent } from "@/lib/api/templates";
import { queryKeys } from "@/lib/query-keys";
import { useRefreshLostAccess } from "@/lib/workspace/organization";
import { useWorkspace } from "@/lib/workspace/provider";

const keys = queryKeys.workspace;

export type TemplateDetails = {
  template: Template;
  /** The draft, or the published version when nothing waits for a publication. */
  content: TemplateContent;
  needsReview: boolean;
};

export function useTemplates(includeArchived: boolean) {
  const { workspace, permissions } = useWorkspace();
  return useQuery({
    queryKey: [...keys.templates(workspace.id), includeArchived],
    queryFn: () => templatesApi.list(workspace.id, includeArchived),
    enabled: permissions.canManageTemplates,
    staleTime: 0,
  });
}

async function readTemplate(workspaceId: string, templateId: string): Promise<TemplateDetails> {
  const template = await templatesApi.get(workspaceId, templateId);
  if (template.has_draft || template.version === null) {
    const draft = await templatesApi.getDraft(workspaceId, templateId);
    return { template, content: draft.content, needsReview: draft.needs_review };
  }
  const { content } = await templatesApi.getVersion(workspaceId, templateId, template.version);
  return { template, content, needsReview: false };
}

/** Every visit reads the template again, but nothing replaces it under the hands of the person who edits it. */
export function useTemplate(templateId: string) {
  const { workspace, permissions } = useWorkspace();
  return useQuery({
    queryKey: keys.template(workspace.id, templateId),
    queryFn: () => readTemplate(workspace.id, templateId),
    enabled: permissions.canManageTemplates,
    staleTime: Infinity,
    gcTime: 0,
  });
}

function useCreate<Body>(create: (workspaceId: string, body: Body) => Promise<Template>) {
  const { workspace, paths } = useWorkspace();
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Body) => create(workspace.id, body),
    onSuccess: ({ id }) => {
      void queryClient.invalidateQueries({ queryKey: keys.templates(workspace.id) });
      router.push(paths.template(id));
    },
    onError: useRefreshLostAccess(),
  });
}

export function useCreateTemplate() {
  return useCreate<TemplateContent>(templatesApi.create);
}

export function useCreateTemplateFromText() {
  return useCreate<CoreSchemas["TemplateFromTextRequest"]>(templatesApi.createFromText);
}

function useTemplateMutation<Variables, Result>(
  templateId: string,
  mutationFn: (workspaceId: string, input: Variables) => Promise<Result>,
  apply: (current: TemplateDetails, result: Result) => TemplateDetails,
) {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Variables) => mutationFn(workspace.id, input),
    onSuccess: (result) => {
      queryClient.setQueryData<TemplateDetails>(
        keys.template(workspace.id, templateId),
        (current) => current && apply(current, result),
      );
      return queryClient.invalidateQueries({ queryKey: keys.templates(workspace.id) });
    },
    onError: useRefreshLostAccess(),
  });
}

export function useSaveDraft(templateId: string) {
  return useTemplateMutation(
    templateId,
    (workspaceId, content: TemplateContent) =>
      templatesApi.saveDraft(workspaceId, templateId, content),
    ({ template }, draft) => ({
      template: { ...template, has_draft: true },
      content: draft.content,
      needsReview: draft.needs_review,
    }),
  );
}

export function usePublishTemplate(templateId: string) {
  return useTemplateMutation(
    templateId,
    (workspaceId, _: void) => templatesApi.publish(workspaceId, templateId),
    ({ template }, version) => ({
      template: {
        ...template,
        status: "published",
        has_draft: false,
        version: version.number,
        version_id: version.id,
      },
      content: version.content,
      needsReview: false,
    }),
  );
}

export function useArchiveTemplate(templateId: string) {
  return useTemplateMutation(
    templateId,
    (workspaceId, _: void) => templatesApi.archive(workspaceId, templateId),
    (current, template) => ({ ...current, template }),
  );
}
