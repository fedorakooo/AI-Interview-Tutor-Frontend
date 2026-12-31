import { core, inWorkspace, WORKSPACE, type CoreSchemas } from "./core";

export type Template = CoreSchemas["TemplateResponse"];
export type TemplateContent = CoreSchemas["TemplateContent"];
export type TemplateTopic = CoreSchemas["TrainingTopic"];
export type TemplateQuestion = CoreSchemas["CustomQuestion"];
export type TemplateDuration = Template["duration_minutes"];

export const DURATIONS: TemplateDuration[] = [15, 30, 45, 60];

const TEMPLATES = `${WORKSPACE}/training-templates` as const;
const TEMPLATE = `${TEMPLATES}/{template_id}` as const;

const inTemplate = (workspaceId: string, templateId: string) => ({
  path: { workspace_id: workspaceId, template_id: templateId },
});

export const templatesApi = {
  list: (workspaceId: string, includeArchived: boolean) =>
    core.get(TEMPLATES, {
      ...inWorkspace(workspaceId),
      query: { include_archived: includeArchived },
    }),

  create: (workspaceId: string, body: TemplateContent) =>
    core.post(TEMPLATES, { ...inWorkspace(workspaceId), body }),

  createFromText: (workspaceId: string, body: CoreSchemas["TemplateFromTextRequest"]) =>
    core.post(`${TEMPLATES}/from-text`, { ...inWorkspace(workspaceId), body }),

  get: (workspaceId: string, templateId: string) =>
    core.get(TEMPLATE, inTemplate(workspaceId, templateId)),

  getDraft: (workspaceId: string, templateId: string) =>
    core.get(`${TEMPLATE}/draft`, inTemplate(workspaceId, templateId)),

  saveDraft: (workspaceId: string, templateId: string, body: TemplateContent) =>
    core.put(`${TEMPLATE}/draft`, { ...inTemplate(workspaceId, templateId), body }),

  getVersion: (workspaceId: string, templateId: string, number: number) =>
    core.get(`${TEMPLATE}/versions/{number}`, {
      path: { workspace_id: workspaceId, template_id: templateId, number },
    }),

  publish: (workspaceId: string, templateId: string) =>
    core.post(`${TEMPLATE}/versions`, inTemplate(workspaceId, templateId)),

  archive: (workspaceId: string, templateId: string) =>
    core.post(`${TEMPLATE}/archive`, inTemplate(workspaceId, templateId)),
};
