import type {
  BrowserContext,
  Page,
  Route,
  WebSocketRoute,
} from "@playwright/test";
import type { components } from "../../src/lib/contracts/platform-core";
import type { FakeBilling } from "./billing";
import type { FakeLearning } from "./learning";
import {
  FakeOrganization,
  ROBIN,
  TEAM,
  type Answer,
  type DeployedEntitlements,
  type Person,
} from "./organization";
import { PERSONAL_PROGRESS, TEAM_PROGRESS } from "./progress";

type Schemas = components["schemas"];

export const PERSONAL = "11111111-1111-4111-8111-111111111111";
export { TEAM };
export const SESSION = "33333333-3333-4333-8333-333333333333";
export const interviewEventId = (seq: number) =>
  `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`;
export const BASE_URL = `http://localhost:${process.env.E2E_PORT ?? 3000}`;
const NOW = "2026-12-01T10:00:00Z";
/** What the Backend writes instead of a limit that is not in force. Nobody may see it. */
export const UNLIMITED = 2147483647;

function accessToken({ id, username }: Person, role: string): string {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const claims = { id, username, role, is_blocked: false };
  return `${encode({ alg: "none" })}.${encode(claims)}.signature`;
}

type InterviewEvent =
  | {
      seq: number;
      role: "interviewer" | "candidate";
      text: string;
      turnId: string;
    }
  | { seq: number; role: "completed" };

/**
 * The Backend as the browser sees it: the REST routes and the protocol of the interview socket. The state lives here, so
 * a reload of the page meets the same interview.
 */
export class FakeBackend {
  platformRole: "USER" | "PLATFORM_ADMIN" = "USER";
  isEmailVerified = true;
  hasConsent = false;
  isReportReady = true;
  isPartial = false;
  /** The state of a report whose scores are known already. */
  reportStatus: Schemas["AssessmentStatus"] = "ready";
  areSourcesFailing = false;
  hasSources = true;
  progress: Record<string, Schemas["TrainingProgressResponse"]["topics"]> = {
    [PERSONAL]: PERSONAL_PROGRESS,
    [TEAM]: TEAM_PROGRESS,
  };
  /** The answer to a log-out waits for it. */
  logoutGate: Promise<void> = Promise.resolve();
  usedInterviews = 0;
  /** Null for the Backend that has no such routes and fields yet. */
  learning: FakeLearning | null = null;
  billing: FakeBilling | null = null;
  /** A self-hosted installation of one organization without the payments. */
  isSelfHosted = false;
  cvUploads = 0;
  connectionTokens: string[] = [];
  hellos: { token: string; last_event_id: string | null }[] = [];
  corruptNextReply = false;
  rejectNextAnswer = false;
  requests: { method: string; path: string; body: unknown }[] = [];
  /** Every address that the page has asked for, with the sockets. */
  urls: string[] = [];
  private status: Schemas["SessionStatus"] | null = null;
  private dataExport: Schemas["DataExportResponse"] | null = null;
  private feedback: Schemas["FeedbackResponse"] | null = null;
  private preferredFormat: Schemas["SourceFormat"] | null = null;
  private events: InterviewEvent[] = [];
  private interviewWorkspace = PERSONAL;

  constructor(
    private readonly context: BrowserContext,
    /** Who signs in with this browser. */
    public person: Person = ROBIN,
    readonly organization = new FakeOrganization(),
  ) {}

  async install(page: Page): Promise<void> {
    page.on("request", (request) => this.urls.push(request.url()));
    await page.route("**/api/auth/**", (route) => this.handleAuth(route));
    await page.route("**/api/v1/**", (route) => this.handleCore(route));
    await page.routeWebSocket("**/api/v1/interview/ws", (socket) =>
      this.handleSocket(socket),
    );
  }

  async signIn(): Promise<void> {
    await this.context.addCookies([
      {
        name: "ait_refresh",
        value: "refresh",
        url: BASE_URL,
        httpOnly: true,
      },
    ]);
  }

  async signOut(): Promise<void> {
    await this.context.clearCookies({ name: "ait_refresh" });
  }

  async hasSession(): Promise<boolean> {
    return (await this.context.cookies()).some(({ name }) => name === "ait_refresh");
  }

  startInterview(): void {
    this.status = "in_progress";
  }

  bodyOf(method: string, suffix: string): unknown {
    return this.requests.findLast(
      (request) => request.method === method && request.path.endsWith(suffix),
    )?.body;
  }

  private async handleAuth(route: Route): Promise<void> {
    const url = route.request().url();
    if (url.endsWith("/logout")) {
      await this.logoutGate;
      await this.signOut();
      return route.fulfill({ json: { revoked: true } });
    }
    const isSignedIn = await this.hasSession();
    if (url.endsWith("/refresh") && !isSignedIn) {
      return route.fulfill({
        status: 401,
        json: { detail: "Refresh session is missing" },
      });
    }
    await this.signIn();
    return route.fulfill({
      json: { access_token: accessToken(this.person, this.platformRole), auth_type: "BEARER" },
    });
  }

  private async handleCore(route: Route): Promise<void> {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();
    const isJson = request.headers()["content-type"]?.includes("json");
    this.requests.push({
      method,
      path,
      body: isJson ? request.postDataJSON() : null,
    });
    const [status, json] = this.answer(
      method,
      path,
      isJson ? request.postDataJSON() : null,
    );
    return status === 204
      ? route.fulfill({ status })
      : route.fulfill({ status, json });
  }

  private answer(method: string, path: string, body: unknown): Answer {
    const accepted = /^\/api\/v1\/workspace-invitations\/([^/]+)\/accept$/.exec(
      path,
    );
    if (accepted) {
      return this.organization.accept(
        accepted[1] ?? "",
        this.person,
        this.isEmailVerified,
      );
    }
    const scoped = /^\/api\/v1\/workspaces\/([^/]+)(\/.*)?$/.exec(path);
    if (scoped)
      return this.answerWorkspace(
        method,
        scoped[1] ?? "",
        scoped[2] ?? "",
        body,
      );
    switch (`${method} ${path}`) {
      case "POST /api/v1/auth/signup":
      case "GET /api/v1/user/me/":
        return [200, this.user()];
      case "POST /api/v1/auth/verify-email/link-token":
        this.isEmailVerified = true;
        return [200, {}];
      case "GET /api/v1/workspaces":
        return [200, this.workspaces()];
      case "POST /api/v1/workspaces":
        if (this.isSelfHosted) {
          return [409, { code: "ORGANIZATION_EXISTS", detail: "It already has one" }];
        }
        this.organization.name = (
          body as Schemas["OrganizationCreateRequest"]
        ).name;
        this.organization.plan = null;
        this.organization.members = [{ person: this.person, role: "owner" }];
        return [201, this.organization.workspace(this.person.id)];
      case "GET /api/v1/user/me/data-export":
        return this.dataExport
          ? [200, this.dataExport]
          : [404, { code: "DATA_EXPORT_NOT_FOUND", detail: "No copy" }];
      case "POST /api/v1/user/me/data-export":
        this.dataExport = {
          status: "ready",
          requested_at: NOW,
          expires_at: NOW,
        };
        return [202, this.dataExport];
      case "GET /api/v1/user/me/consents":
        return [200, [this.consent()]];
      case "POST /api/v1/user/me/consents":
        this.hasConsent = true;
        return [201, this.consent()];
      case "PUT /api/v1/users/me/source-preferences":
        this.preferredFormat = (
          body as Schemas["SourcePreferences"]
        ).preferred_format;
        return [200, { preferred_format: this.preferredFormat }];
      case "GET /api/v1/users/me/source-preferences":
        return [200, { preferred_format: this.preferredFormat }];
    }
    return [
      404,
      { code: "NOT_FOUND", detail: `The fake has no ${method} ${path}` },
    ];
  }

  private answerWorkspace(
    method: string,
    workspaceId: string,
    path: string,
    body: unknown,
  ): Answer {
    if (path === "/billing/entitlements") return this.answerEntitlements(workspaceId);
    if (this.isSelfHosted && /^\/(billing|plan-requests)/.test(path)) {
      return [404, { detail: "Not Found" }];
    }
    const added =
      this.learning?.answer(method, path, body) ??
      (this.isPaying(workspaceId) ? this.billing?.answer(method, path, body) : null);
    if (added) return added;
    if (workspaceId === TEAM) {
      const answer = this.organization.answer(method, path, body, this.person);
      if (answer) return answer;
    }
    const session = `/interview-sessions/${SESSION}`;
    const isStarted = !!this.status && workspaceId === this.interviewWorkspace;
    switch (`${method} ${path}`) {
      case "POST /plan-requests":
        return [
          201,
          {
            id: "request",
            workspace_id: workspaceId,
            requested_plan: (body as Schemas["PlanRequestCreateRequest"]).plan,
            status: "open",
            created_at: NOW,
          } satisfies Schemas["PlanRequestResponse"],
        ];
      case "GET /cvs":
        return [200, this.cvUploads > 0 ? [this.cv()] : []];
      case "POST /cvs":
        this.cvUploads += 1;
        return [202, this.cv()];
      case "GET /training-catalogue":
        return [200, [this.template()]];
      case "GET /training-progress":
        return [200, { topics: this.progress[workspaceId] ?? [] }];
      case "GET /interview-sessions":
        return [
          200,
          {
            interviews: isStarted ? [this.interview()] : [],
            next_cursor: null,
          },
        ];
      case "POST /interview-drafts":
        return [200, this.draft()];
      case "POST /interview-drafts/draft/interview-session":
      case "POST /interview-sessions":
        if (workspaceId === TEAM && !this.organization.isSelfTrainingOn) {
          return [
            403,
            { code: "SELF_TRAINING_DISABLED", detail: "Self-training is off" },
          ];
        }
        this.status = "created";
        this.interviewWorkspace = workspaceId;
        return [201, this.interview()];
      case `GET ${session}`:
        return isStarted
          ? [200, this.interview()]
          : [404, { detail: "Not found" }];
      case `DELETE ${session}`:
        this.status = null;
        return [204, null];
      case `POST ${session}/connection-token`: {
        const token = `connection-token-${this.connectionTokens.length + 1}`;
        this.connectionTokens.push(token);
        return [
          200,
          {
            token,
            expires_at: NOW,
          } satisfies Schemas["ConnectionTokenResponse"],
        ];
      }
      case `GET ${session}/report`:
        return [200, this.report()];
      case `GET ${session}/sources`:
        return this.areSourcesFailing
          ? [500, { detail: "Internal Server Error" }]
          : [200, this.hasSources ? this.sources() : { topics: [] }];
      case `GET ${session}/report-feedback`:
        return this.feedback
          ? [200, this.feedback]
          : [404, { code: "REPORT_FEEDBACK_NOT_FOUND", detail: "No feedback" }];
      case `PUT ${session}/report-feedback`: {
        const { comment, transcript_access_granted } =
          body as Schemas["FeedbackRequest"];
        this.feedback = {
          id: "feedback",
          comment,
          transcript_access_granted: transcript_access_granted ?? false,
          created_at: NOW,
        };
        return [200, this.feedback];
      }
    }
    return [
      404,
      { code: "NOT_FOUND", detail: `The fake has no ${method} ${path}` },
    ];
  }

  private isPaying(workspaceId: string): boolean {
    return (this.billing?.kind === "organization") === (workspaceId === TEAM);
  }

  private answerEntitlements(workspaceId: string): Answer {
    const found =
      workspaceId === TEAM
        ? this.organization.answer("GET", "/billing/entitlements", null, this.person)
        : ([200, this.entitlements()] satisfies Answer);
    if (found?.[0] !== 200 || (!this.learning && !this.billing && !this.isSelfHosted)) {
      return found ?? [404, {}];
    }
    const { usedQuizzes: used = 0, quizLimit: limit = 0 } = this.learning ?? {};
    const entitlements = found[1] as DeployedEntitlements;
    if (this.isSelfHosted) {
      return [
        200,
        {
          ...entitlements,
          plan: workspaceId === TEAM ? "team" : "pro",
          status: "active",
          is_unlimited: true,
          period_end: null,
          seats: { total: UNLIMITED, taken: entitlements.seats.taken },
          interviews: {
            limit: UNLIMITED,
            is_monthly: true,
            needs_verified_email: false,
            renews_at: "2027-01-01T00:00:00Z",
          },
          packs: [],
          payment: null,
          quizzes: { limit: UNLIMITED, used },
        } satisfies Schemas["EntitlementsResponse"],
      ];
    }
    return [
      200,
      {
        ...entitlements,
        is_unlimited: false,
        packs: [],
        payment: null,
        quizzes: { limit, used },
        ...(this.isPaying(workspaceId) ? this.billing?.changes : {}),
      } satisfies Schemas["EntitlementsResponse"],
    ];
  }

  private handleSocket(socket: WebSocketRoute): void {
    this.urls.push(socket.url());
    const send = (message: object) => socket.send(JSON.stringify(message));
    const sendEvent = (event: InterviewEvent, isLive: boolean) => {
      const eventId = interviewEventId(event.seq);
      if (event.role === "completed") {
        send({ type: "session_completed", event_id: eventId, seq: event.seq });
      } else if (isLive) {
        const ids = { turn_id: event.turnId, message_id: eventId };
        send({ type: "interviewer_message_started", ...ids });
        send({
          type: "interviewer_message_delta",
          ...ids,
          delta: event.text.slice(0, 5),
        });
        send({
          type: "interviewer_message_completed",
          ...ids,
          event_id: eventId,
          seq: event.seq,
          text: event.text,
        });
      } else {
        const { seq, role, text } = event;
        send({
          type: "transcript_entry",
          event_id: eventId,
          seq,
          role,
          text,
          occurred_at: NOW,
        });
      }
    };
    const add = (event: InterviewEvent) => {
      this.events.push(event);
      return event;
    };
    const finish = () => {
      this.status = "completed";
      this.usedInterviews = 1;
      sendEvent(add({ seq: this.events.length + 1, role: "completed" }), true);
    };

    socket.onMessage((raw) => {
      const message = JSON.parse(String(raw));
      switch (message.type) {
        case "hello": {
          this.hellos.push({
            token: message.token,
            last_event_id: message.last_event_id,
          });
          send({
            type: "ready",
            protocol_version: 1,
            attempt_id: SESSION,
            language: "en",
            question_count: 2,
            duration_minutes: 30,
            last_event_id: message.last_event_id,
          });
          const last = this.events.findIndex(
            ({ seq }) => interviewEventId(seq) === message.last_event_id,
          );
          this.events
            .slice(last + 1)
            .forEach((event) => sendEvent(event, false));
          if (this.events.length === 0) {
            const text = "Tell me about yourself";
            sendEvent(
              add({ seq: 1, role: "interviewer", text, turnId: crypto.randomUUID() }),
              true,
            );
          }
          return;
        }
        case "ping":
          return send({ type: "pong" });
        case "candidate_message":
        case "skip_question": {
          if (message.type === "candidate_message" && this.rejectNextAnswer) {
            this.rejectNextAnswer = false;
            return send({
              type: "error",
              code: "turn_conflict",
              message: "Answer was not accepted",
              retryable: false,
            });
          }
          this.status = "in_progress";
          const text = message.text ?? "I don't know, next question";
          const turnId = message.turn_id;
          const answers = this.events.filter(
            ({ role }) => role === "candidate",
          ).length;
          add({ seq: this.events.length + 1, role: "candidate", text, turnId });
          const question =
            answers === 0 ? "What is a deadlock?" : "Thank you, that is all";
          const seq = this.events.length + 1;
          const reply = add({ seq, role: "interviewer", text: question, turnId });
          if (this.corruptNextReply) {
            this.corruptNextReply = false;
            return send({ type: "session_completed", event_id: interviewEventId(seq) });
          }
          sendEvent(reply, true);
          if (answers > 0) finish();
          return;
        }
        case "request_hint":
          return send({
            type: "hint",
            turn_id: message.turn_id,
            event_id: crypto.randomUUID(),
            seq: this.events.length + 1,
            text: "Think about two locks",
          });
        case "end_session":
          return finish();
      }
    });
  }

  private user(): Schemas["UserResponse"] {
    return {
      id: this.person.id,
      first_name: this.person.firstName,
      second_name: this.person.lastName,
      username: this.person.username,
      phone_number: "+12345678901",
      email: this.person.email,
      role: "USER",
      is_blocked: false,
      is_email_verified: this.isEmailVerified,
      created_at: NOW,
      modified_at: NOW,
    };
  }

  private workspaces(): Schemas["WorkspaceResponse"][] {
    const personal: Schemas["WorkspaceResponse"] = {
      id: PERSONAL,
      kind: "personal",
      name: "Personal",
      owner_user_id: this.person.id,
      personal_features_enabled: true,
      retention_days: null,
      role: "owner",
      created_at: NOW,
    };
    const { id } = this.person;
    return this.organization.roleOf(id)
      ? [personal, this.organization.workspace(id)]
      : [personal];
  }

  private consent(): Schemas["ConsentResponse"] {
    return {
      kind: "cv_ai_provider",
      document_version: "2026-12",
      accepted_at: this.hasConsent ? NOW : null,
    };
  }

  private entitlements(): DeployedEntitlements {
    return {
      plan: "trial",
      status: "active",
      period_start: NOW,
      period_end: null,
      seats: { total: 1, taken: 1 },
      interviews: {
        limit: this.isEmailVerified ? 3 : 0,
        is_monthly: false,
        needs_verified_email: !this.isEmailVerified,
        renews_at: null,
      },
      usage: { interviews_used: this.usedInterviews, interviews_reserved: 0 },
    };
  }

  private cv(): Schemas["CvResponse"] {
    return {
      id: "cv",
      correlation_id: "cv-correlation",
      status: "completed",
      original_filename: "resume.pdf",
      error_code: null,
      created_at: NOW,
      updated_at: NOW,
    };
  }

  private topics(): Schemas["TopicSummary"][] {
    return [
      { id: "concurrency", skill: "Concurrency", required: true, weight: 60 },
      { id: "sql", skill: "SQL", required: false, weight: 40 },
    ];
  }

  private template(): Schemas["CatalogueTemplateResponse"] {
    return {
      id: "template",
      version_id: "version",
      version: 1,
      key: "python-backend",
      kind: "speciality",
      title: "Python backend",
      description: "Services, databases and concurrency",
      duration_minutes: 30,
      cv_policy: "optional",
      languages: ["en"],
      levels: ["middle", "senior"],
      topics: this.topics(),
    };
  }

  private draft(): Schemas["InterviewDraftResponse"] {
    return {
      id: "draft",
      title: "Backend engineer",
      topics: this.topics(),
      level: "middle",
      language: "en",
      duration_minutes: 30,
      cv_policy: "optional",
      expires_at: "2026-12-02T10:00:00Z",
    };
  }

  private interview(): Schemas["InterviewResponse"] {
    const isCompleted = this.status === "completed";
    return {
      id: SESSION,
      title: "Python backend",
      level: "middle",
      language: "en",
      status: this.status ?? "created",
      template_version_id: "version",
      created_at: NOW,
      started_at: this.status === "created" ? null : NOW,
      finished_at: isCompleted ? NOW : null,
      start_deadline: NOW,
      report: isCompleted
        ? {
            status: this.isReportReady ? this.reportStatus : "collecting",
            is_partial: this.isReportReady ? this.isPartial : null,
            overall_score: this.isReportReady && !this.isPartial ? 72 : null,
          }
        : null,
    };
  }

  private report(): Schemas["ReportResponse"] {
    return {
      session_id: SESSION,
      status: this.reportStatus,
      overall_score: this.isPartial ? null : 72,
      is_partial: this.isPartial,
      summary: "A solid base with a gap in SQL.",
      created_at: NOW,
      finished_at: NOW,
      topics: [
        {
          topic_id: "concurrency",
          title: "Concurrency",
          required: true,
          weight: 60,
          verdict: this.isPartial ? "not_assessed" : "adequate",
          explanation: "The answer names the conditions of a deadlock.",
          improvement: null,
          covered: ["Lock order"],
          missed: [],
          is_assisted: true,
          answers: [
            {
              answer_seq: 4,
              is_assisted: true,
              is_skipped: false,
              level: "adequate",
              quotes: ["Two threads wait"],
            },
          ],
        },
        {
          topic_id: "sql",
          title: "SQL",
          required: false,
          weight: 40,
          verdict: "weak",
          explanation: "Indexes were not covered.",
          improvement: "Read about indexes.",
          covered: [],
          missed: ["Indexes"],
          is_assisted: false,
          answers: [],
        },
      ],
    };
  }

  private sources(): Schemas["ReportSourcesResponse"] {
    return {
      topics: [
        {
          topic_id: "sql",
          title: "SQL",
          is_approximate: true,
          matched_title: "Relational databases",
          sources: [
            {
              id: "source",
              url: "https://example.com/indexes",
              title: "About indexes",
              format: "article",
              level: "middle",
              language: "en",
            },
          ],
        },
      ],
    };
  }
}
