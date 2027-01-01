import type { components } from "../../src/lib/contracts/platform-core";

type Schemas = components["schemas"];
type Role = Schemas["WorkspaceRole"];
/** The Backend that is deployed today does not have these fields. */
export type DeployedEntitlements = Omit<
  Schemas["EntitlementsResponse"],
  "is_unlimited" | "packs" | "payment" | "quizzes"
>;
export type Answer = [status: number, json: unknown];

export type Person = {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
};

const createPerson = (id: string, firstName: string): Person => ({
  id,
  firstName,
  lastName: "Example",
  username: `${firstName.toLowerCase()}.doe`,
  email: `${firstName.toLowerCase()}@example.com`,
});

export const ROBIN = createPerson("user", "Robin");
export const SAM = createPerson("owner", "Sam");
export const KIM = createPerson("kim", "Kim");

export const TEAM = "22222222-2222-4222-8222-222222222222";
const NOW = "2026-12-01T10:00:00Z";

type Content = Schemas["TemplateContent"];
type StoredTemplate = {
  id: string;
  draft: Content | null;
  needsReview: boolean;
  versions: Content[];
  isArchived: boolean;
};

export const refuse = (status: number, code: string): Answer => [status, { code, detail: code }];

/** One organization, which several people with browsers of their own can share. */
export class FakeOrganization {
  name = "Example Team";
  isClosed = false;
  isSelfTrainingOn = true;
  plan: Schemas["Plan"] | null = "team_pilot";
  seats = 5;
  usedInterviews = 0;
  members: { person: Person; role: Role }[] = [
    { person: SAM, role: "owner" },
    { person: ROBIN, role: "member" },
  ];
  invitations: { id: string; token: string; email: string; role: Role }[] = [];
  templates: StoredTemplate[] = [];
  private lastId = 0;

  roleOf(personId: string): Role | undefined {
    return this.isClosed
      ? undefined
      : this.members.find(({ person }) => person.id === personId)?.role;
  }

  setRole(personId: string, role: Role): void {
    this.members = this.members.map((item) =>
      item.person.id === personId ? { ...item, role } : item,
    );
  }

  workspace(personId: string): Schemas["WorkspaceResponse"] {
    return {
      id: TEAM,
      kind: "organization",
      name: this.name,
      owner_user_id: this.members.find(({ role }) => role === "owner")?.person.id ?? "",
      personal_features_enabled: this.isSelfTrainingOn,
      retention_days: 365,
      role: this.roleOf(personId) ?? "member",
      created_at: NOW,
    };
  }

  accept(token: string, visitor: Person, isEmailVerified: boolean): Answer {
    const invitation = this.invitations.find((item) => item.token === token);
    if (!invitation) return refuse(404, "INVITATION_NOT_FOUND");
    if (invitation.email !== visitor.email) return refuse(403, "INVITATION_EMAIL_MISMATCH");
    if (!isEmailVerified) return refuse(403, "EMAIL_NOT_VERIFIED");
    this.invitations = this.invitations.filter((item) => item !== invitation);
    this.members.push({ person: visitor, role: invitation.role });
    return [200, this.workspace(visitor.id)];
  }

  /** Empty for the routes that every workspace has. */
  answer(method: string, path: string, body: unknown, visitor: Person): Answer | null {
    const role = this.roleOf(visitor.id);
    if (!role) return refuse(404, "WORKSPACE_NOT_FOUND");
    const isManager = role !== "member";
    const isOwner = role === "owner";
    const denied = refuse(403, "WORKSPACE_ACCESS_DENIED");
    const [, section, id, action] = path.split("/");

    switch (`${method} /${section ?? ""}`) {
      case "PATCH /": {
        if (!isManager) return denied;
        const changes = body as Schemas["WorkspaceUpdateRequest"];
        this.name = changes.name ?? this.name;
        this.isSelfTrainingOn = changes.personal_features_enabled ?? this.isSelfTrainingOn;
        return [200, this.workspace(visitor.id)];
      }
      case "DELETE /":
        if (!isOwner) return denied;
        this.isClosed = true;
        return [204, null];
      case "POST /transfer-ownership":
        if (!isOwner) return denied;
        this.setRole(visitor.id, "admin");
        this.setRole((body as Schemas["OwnershipTransferRequest"]).user_id, "owner");
        return [200, this.workspace(visitor.id)];
      case "GET /billing":
        if (id !== "entitlements") return null;
        return isManager ? [200, this.buildEntitlements()] : denied;
      case "POST /plan-requests":
        return isOwner ? null : denied;
      case "GET /members":
        return isManager ? [200, this.members.map(toMember)] : denied;
      case "PATCH /members": {
        if (!isOwner || !id) return denied;
        const next = (body as Schemas["MemberRoleRequest"]).role;
        this.setRole(id, next);
        return [200, { user_id: id, role: next } satisfies Schemas["MemberRoleResponse"]];
      }
      case "DELETE /members": {
        const member = this.members.find(({ person }) => person.id === id);
        if (!member) return refuse(404, "MEMBER_NOT_FOUND");
        if (!isManager || (member.role === "admin" && !isOwner)) return denied;
        if (member.role === "owner") return refuse(409, "OWNER_REQUIRED");
        this.members = this.members.filter((item) => item !== member);
        return [204, null];
      }
      case "GET /invitations":
        return isManager ? [200, this.invitations.map(toInvitation)] : denied;
      case "POST /invitations":
        return isManager ? this.invite(body as Schemas["InvitationCreateRequest"]) : denied;
      case "DELETE /invitations":
        if (!isManager) return denied;
        this.invitations = this.invitations.filter((item) => item.id !== id);
        return [204, null];
    }
    if (section !== "training-templates") return null;
    return isManager ? this.answerTemplate(method, id, action, body) : denied;
  }

  private invite({ email, role }: Schemas["InvitationCreateRequest"]): Answer {
    if (!this.plan) return refuse(409, "PLAN_REQUIRED");
    if (this.countTakenSeats() >= this.seats) return refuse(409, "SEAT_LIMIT_REACHED");
    const id = this.createId("invitation");
    const invitation = { id, token: `token-${id}`, email, role };
    this.invitations.push(invitation);
    return [201, toInvitation(invitation)];
  }

  private answerTemplate(
    method: string,
    id: string | undefined,
    action: string | undefined,
    body: unknown,
  ): Answer {
    if (!id && method === "GET") {
      return [200, this.templates.filter(({ isArchived }) => !isArchived).map(toTemplate)];
    }
    if (!id || id === "from-text") {
      const template: StoredTemplate = {
        id: this.createId("template"),
        draft: id
          ? createGeneratedContent(body as Schemas["TemplateFromTextRequest"])
          : (body as Content),
        needsReview: !!id,
        versions: [],
        isArchived: false,
      };
      this.templates.push(template);
      return [201, toTemplate(template)];
    }
    const template = this.templates.find((item) => item.id === id);
    if (!template) return refuse(404, "TRAINING_TEMPLATE_NOT_FOUND");
    switch (`${method} ${action ?? ""}`) {
      case "GET ":
        return [200, toTemplate(template)];
      case "GET versions":
        return [200, toVersion(template)];
      case "PUT draft":
        template.draft = body as Content;
        template.needsReview = false;
        return [200, toDraft(template)];
      case "GET draft":
        return template.draft
          ? [200, toDraft(template)]
          : refuse(404, "TRAINING_TEMPLATE_DRAFT_NOT_FOUND");
      case "POST versions":
        if (template.needsReview) return refuse(409, "TRAINING_TEMPLATE_DRAFT_NOT_REVIEWED");
        if (!template.draft) return refuse(404, "TRAINING_TEMPLATE_DRAFT_NOT_FOUND");
        template.versions.push(template.draft);
        template.draft = null;
        return [201, toVersion(template)];
      case "POST archive":
        template.isArchived = true;
        return [200, toTemplate(template)];
    }
    return refuse(404, "NOT_FOUND");
  }

  private countTakenSeats(): number {
    return this.members.length + this.invitations.length;
  }

  private createId(kind: string): string {
    this.lastId += 1;
    return `${kind}-${this.lastId}`;
  }

  private buildEntitlements(): DeployedEntitlements {
    return {
      plan: this.plan,
      status: this.plan ? "active" : "inactive",
      period_start: this.plan ? NOW : null,
      period_end: this.plan ? "2026-12-31T10:00:00Z" : null,
      seats: { total: this.plan ? this.seats : 0, taken: this.countTakenSeats() },
      interviews: {
        limit: this.plan ? 10 : 0,
        is_monthly: false,
        needs_verified_email: false,
        renews_at: null,
      },
      usage: { interviews_used: this.usedInterviews, interviews_reserved: 0 },
    };
  }
}

function toMember({
  person: { id, firstName, lastName, email },
  role,
}: FakeOrganization["members"][number]): Schemas["MemberResponse"] {
  return {
    user_id: id,
    first_name: firstName,
    second_name: lastName,
    email,
    role,
    joined_at: NOW,
  };
}

function toInvitation({
  id,
  email,
  role,
}: FakeOrganization["invitations"][number]): Schemas["InvitationResponse"] {
  return { id, email, role, created_at: NOW, expires_at: "2026-12-08T10:00:00Z" };
}

function toTemplate(template: StoredTemplate): Schemas["TemplateResponse"] {
  const { id, draft, versions, isArchived } = template;
  const { title, description, template: snapshot } = (versions.at(-1) ?? draft) as Content;
  return {
    id,
    status: isArchived ? "archived" : versions.length > 0 ? "published" : "draft",
    version: versions.length || null,
    version_id: versions.length > 0 ? `${id}-version-${versions.length}` : null,
    has_draft: draft !== null,
    title,
    description,
    level: snapshot.level,
    language: snapshot.language,
    duration_minutes: snapshot.duration_minutes,
    cv_policy: snapshot.cv_policy,
    topics: snapshot.topics.map(({ id: topicId, skill, required, weight }) => ({
      id: topicId,
      skill,
      required,
      weight,
    })),
    created_at: NOW,
    updated_at: NOW,
  };
}

function toDraft({ id, draft, needsReview }: StoredTemplate): Schemas["DraftResponse"] {
  return {
    template_id: id,
    content: draft as Content,
    needs_review: needsReview,
    updated_at: NOW,
  };
}

function toVersion({ id, versions }: StoredTemplate): Schemas["VersionResponse"] {
  return {
    id: `${id}-version-${versions.length}`,
    template_id: id,
    number: versions.length,
    content: versions.at(-1) as Content,
    published_at: NOW,
  };
}

function createGeneratedContent({
  level,
  language,
  duration_minutes: duration,
}: Schemas["TemplateFromTextRequest"]): Content {
  const topic = {
    what_to_learn: "",
    guidance: "",
    method: "questions" as const,
    min_evidence: 1,
    max_questions: 3,
    must_cover: [],
    strong_signals: [],
    weak_signals: [],
  };
  return {
    title: "Backend team",
    description: "",
    template: {
      schema_version: 3,
      level,
      language,
      duration_minutes: duration ?? 45,
      mode: "technical",
      question_count: 10,
      cv_policy: "optional",
      skip: [],
      custom_questions: [],
      topics: [
        { ...topic, id: "sql", skill: "SQL", required: true, weight: 60 },
        { ...topic, id: "queues", skill: "Queues", required: false, weight: 40 },
      ],
    },
  };
}
