import { core, type CoreSchemas } from "./core";

export type Template = CoreSchemas["TemplateResponse"];
export type TemplateContent = CoreSchemas["TemplateContent"];
export type TemplateTopic = CoreSchemas["TrainingTopic"];
export type TemplateQuestion = CoreSchemas["CustomQuestion"];
export type TemplateDuration = Template["duration_minutes"];

export const DURATIONS: TemplateDuration[] = [15, 30, 45, 60];

const TEMPLATES = "/api/v1/workspaces/{workspace_id}/training-templates";
const TEMPLATE = `${TEMPLATES}/{template_id}` as const;

const one = (workspaceId: string, templateId: string) => ({
  path: { workspace_id: workspaceId, template_id: templateId },
});

export const templatesApi = {
  list: (workspaceId: string, includeArchived: boolean) =>
    core.get(TEMPLATES, {
      path: { workspace_id: workspaceId },
      query: { include_archived: includeArchived },
    }),

  create: (workspaceId: string, body: TemplateContent) =>
    core.post(TEMPLATES, { path: { workspace_id: workspaceId }, body }),

  createFromText: (workspaceId: string, body: CoreSchemas["TemplateFromTextRequest"]) =>
    core.post(`${TEMPLATES}/from-text`, { path: { workspace_id: workspaceId }, body }),

  get: (workspaceId: string, templateId: string) =>
    core.get(TEMPLATE, one(workspaceId, templateId)),

  draft: (workspaceId: string, templateId: string) =>
    core.get(`${TEMPLATE}/draft`, one(workspaceId, templateId)),

  saveDraft: (workspaceId: string, templateId: string, body: TemplateContent) =>
    core.put(`${TEMPLATE}/draft`, { ...one(workspaceId, templateId), body }),

  version: (workspaceId: string, templateId: string, number: number) =>
    core.get(`${TEMPLATE}/versions/{number}`, {
      path: { workspace_id: workspaceId, template_id: templateId, number },
    }),

  publish: (workspaceId: string, templateId: string) =>
    core.post(`${TEMPLATE}/versions`, one(workspaceId, templateId)),

  archive: (workspaceId: string, templateId: string) =>
    core.post(`${TEMPLATE}/archive`, one(workspaceId, templateId)),
};
