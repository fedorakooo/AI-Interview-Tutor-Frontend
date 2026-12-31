import {
  SESSION_REPLACED_CLOSE_CODE,
  type components,
} from "@/lib/contracts/interview-protocol";

type Protocol = components["schemas"];
export type ServerFrame = Protocol["ServerMessage"];
export type ClientFrame = Protocol["ClientMessage"];
export type ErrorCode = Protocol["ErrorCode"];

export type Entry = {
  key: string;
  /** Empty for an own message that the server has confirmed only by its reply. */
  eventId: string | null;
  seq: number;
  kind: "interviewer" | "candidate" | "hint";
  text: string;
};

/** A command of the person that has no answer yet. It keeps its id, so a repeat never counts twice. */
export type Turn = {
  turnId: string;
  kind: "answer" | "skip" | "hint";
  text: string;
  /** The last message that was on the screen when the command was sent. */
  afterSeq: number;
};

export type StopReason =
  | "replaced"
  | "expired"
  | "failed"
  | "abandoned"
  | "finished"
  | "forbidden"
  | "outdated"
  | "unreachable";

export type Notice = "hint_unavailable" | "hint_failed" | "not_accepted" | "end_failed" | "invalid_frame";

export type ConversationState = {
  /** "connecting" lasts until the server has replayed everything that the client missed. */
  connection: "connecting" | "online" | "lost";
  outcome: { kind: "completed" } | { kind: "stopped"; reason: StopReason } | null;
  /** Failed attempts to connect since the last successful one. */
  attempts: number;
  hasBeenOnline: boolean;
  settings: { language: string; questionCount: number; durationMinutes: number } | null;
  entries: Entry[];
  draft: { messageId: string; text: string } | null;
  turn: Turn | null;
  isReplyFailed: boolean;
  isEnding: boolean;
  lastEvent: { id: string; seq: number } | null;
  questionWithoutHint: number | null;
  notice: Notice | null;
  /** An answer that the server did not take. It goes back to the input field. */
  undelivered: string | null;
};

export type ConversationEvent =
  | { type: "invalid_frame" }
  | { type: "connecting" }
  | { type: "frame"; frame: ServerFrame }
  | { type: "lost"; closeCode?: number }
  | { type: "refused"; reason: StopReason }
  | { type: "turn_sent"; turn: Pick<Turn, "turnId" | "kind" | "text"> }
  | { type: "end_requested" }
  | { type: "resume_requested" }
  | { type: "undelivered_restored" };

export const MAX_ATTEMPTS = 8;

export const initialConversation: ConversationState = {
  connection: "connecting",
  outcome: null,
  attempts: 0,
  hasBeenOnline: false,
  settings: null,
  entries: [],
  draft: null,
  turn: null,
  isReplyFailed: false,
  isEnding: false,
  lastEvent: null,
  questionWithoutHint: null,
  notice: null,
  undelivered: null,
};

const STOP_REASONS: Partial<Record<ErrorCode, StopReason>> = {
  session_expired: "expired",
  // Core refuses the context only when the interview did not start in time.
  assessment_not_ready: "expired",
  session_failed: "failed",
  session_abandoned: "abandoned",
  session_replaced: "replaced",
  unsupported_protocol_version: "outdated",
};

export function reduceConversation(
  state: ConversationState,
  event: ConversationEvent,
): ConversationState {
  switch (event.type) {
    case "connecting":
      return { ...state, connection: "connecting", draft: null, isReplyFailed: false };
    case "invalid_frame":
      return state.notice ? state : { ...state, notice: "invalid_frame" };
    case "frame": {
      const next = reduceFrame(state, event.frame);
      if (next.notice === "invalid_frame" && (next.lastEvent !== state.lastEvent || event.frame.type === "ready")) {
        return { ...next, notice: null };
      }
      return next;
    }
    case "lost":
      return handleConnectionLoss(state, event.closeCode);
    case "refused":
      return stopConversation(state, event.reason);
    case "turn_sent": {
      if (!canAnswer(state) || (event.turn.kind === "hint" && !canRequestHint(state))) return state;
      const turn = { ...event.turn, afterSeq: getLastSeq(state) };
      return { ...state, turn, notice: null };
    }
    case "end_requested":
      return state.outcome ? state : { ...state, isEnding: true, notice: null };
    case "resume_requested":
      return { ...state, outcome: null, attempts: 0 };
    case "undelivered_restored":
      return { ...state, undelivered: null };
  }
}

function reduceFrame(state: ConversationState, frame: ServerFrame): ConversationState {
  switch (frame.type) {
    case "ready":
      return {
        ...state,
        settings: {
          language: frame.language,
          questionCount: frame.question_count,
          durationMinutes: frame.duration_minutes,
        },
      };
    case "pong":
      // The server answers in order, so the first pong after "ready" comes after the whole replay.
      return state.connection === "connecting"
        ? { ...state, connection: "online", attempts: 0, hasBeenOnline: true }
        : state;
    case "transcript_entry":
      return addTranscriptEntry(state, frame);
    case "interviewer_message_started":
      return {
        ...state,
        draft: { messageId: frame.message_id, text: "" },
        isReplyFailed: false,
      };
    case "interviewer_message_delta": {
      const text = state.draft?.messageId === frame.message_id ? state.draft.text : "";
      return { ...state, draft: { messageId: frame.message_id, text: text + frame.delta } };
    }
    case "interviewer_message_completed": {
      const isReply = state.turn?.turnId === frame.turn_id;
      const settled = isReply ? settleTurn(state) : state;
      return addEntry(
        { ...settled, draft: null, isReplyFailed: false },
        { eventId: frame.event_id, seq: frame.seq, kind: "interviewer", text: frame.text },
      );
    }
    case "hint": {
      const turn = state.turn?.kind === "hint" ? null : state.turn;
      return addEntry(
        { ...state, turn },
        { eventId: frame.event_id, seq: frame.seq, kind: "hint", text: frame.text },
      );
    }
    case "session_completed":
      return {
        ...settleTurn(state),
        outcome: { kind: "completed" },
        draft: null,
        isEnding: false,
        isReplyFailed: false,
        lastEvent: { id: frame.event_id, seq: frame.seq },
      };
    case "error":
      return reduceError(state, frame.code);
    default:
      return state;
  }
}

function reduceError(state: ConversationState, code: ErrorCode): ConversationState {
  const reason = STOP_REASONS[code];
  if (reason) return stopConversation(state, reason);

  const { turn } = state;
  switch (code) {
    case "session_completed":
      return { ...state, outcome: { kind: "completed" }, turn: null, draft: null, isEnding: false };
    case "session_busy":
      // The previous connection still holds the interview for a moment.
      return handleConnectionLoss(state);
    case "unauthorized":
    case "assessment_unavailable":
    case "engine_unavailable":
      // The server closes the connection next, and the client comes back with a new token.
      return state;
    case "hint_unavailable":
      return {
        ...state,
        turn: turn?.kind === "hint" ? null : turn,
        questionWithoutHint: findLastMessage(state)?.seq ?? null,
        notice: "hint_unavailable",
      };
    case "invalid_message":
    case "turn_conflict":
      if (state.connection !== "online") return state;
      return {
        ...state,
        turn: null,
        draft: null,
        isEnding: false,
        undelivered: turn?.kind === "answer" ? turn.text : state.undelivered,
        notice: "not_accepted",
      };
    default:
      if (turn?.kind === "hint") return { ...state, turn: null, notice: "hint_failed" };
      if (turn || state.connection !== "online" || findLastMessage(state)?.kind !== "interviewer") {
        return { ...state, draft: null, isReplyFailed: true, isEnding: false };
      }
      return state.isEnding ? { ...state, isEnding: false, notice: "end_failed" } : state;
  }
}

function handleConnectionLoss(state: ConversationState, closeCode?: number): ConversationState {
  if (state.outcome) return state;
  if (closeCode === SESSION_REPLACED_CLOSE_CODE) return stopConversation(state, "replaced");
  if (state.attempts >= MAX_ATTEMPTS) return stopConversation(state, "unreachable");
  return { ...state, connection: "lost", attempts: state.attempts + 1, draft: null };
}

function stopConversation(state: ConversationState, reason: StopReason): ConversationState {
  if (state.outcome) return state;
  return { ...state, connection: "lost", outcome: { kind: "stopped", reason }, draft: null };
}

function addTranscriptEntry(
  state: ConversationState,
  frame: Protocol["ServerTranscriptEntry"],
): ConversationState {
  const entry = { eventId: frame.event_id, seq: frame.seq, kind: frame.role, text: frame.text };
  const { turn } = state;
  if (frame.role === "interviewer") {
    // The question has changed, so a hint for the previous one makes no sense.
    return addEntry(turn?.kind === "hint" ? { ...state, turn: null } : state, entry);
  }

  const unconfirmed = findUnconfirmed(state, frame.seq);
  if (unconfirmed) {
    const entries = state.entries.filter((item) => item !== unconfirmed);
    return addEntry({ ...state, entries }, entry);
  }
  if (!turn || frame.seq <= turn.afterSeq) return addEntry(state, entry);

  // The server has an answer to the question of the turn. Another tab can have sent a different one.
  const hasDifferentAnswer = turn.kind === "answer" && normalizeAnswer(turn.text) !== normalizeAnswer(frame.text);
  const undelivered = hasDifferentAnswer ? turn.text : state.undelivered;
  return addEntry({ ...state, turn: null, undelivered }, entry);
}

/** The own message that the live screen has put between the same neighbours. The texts can repeat: "I don't know". */
function findUnconfirmed({ entries }: ConversationState, seq: number): Entry | undefined {
  return entries.find((item, index) => {
    const next = entries[index + 1];
    return item.eventId === null && item.seq <= seq && (!next || seq < next.seq);
  });
}

function normalizeAnswer(text: string): string {
  return text.replaceAll("\u0000", "\ufffd").trim();
}

function addEntry(state: ConversationState, entry: Omit<Entry, "key">): ConversationState {
  const { eventId, seq } = entry;
  if (eventId !== null && state.entries.some((item) => item.eventId === eventId)) return state;
  const added = { ...entry, key: eventId ?? `own-${seq}` };
  const isLatest = eventId !== null && seq > (state.lastEvent?.seq ?? 0);
  return {
    ...state,
    entries: [...state.entries, added].sort((left, right) => left.seq - right.seq),
    lastEvent: isLatest ? { id: eventId, seq } : state.lastEvent,
  };
}

/** The live protocol confirms an answer only by the reply, so the own message is added here. */
function settleTurn(state: ConversationState): ConversationState {
  const { turn } = state;
  if (!turn) return state;
  const settled = { ...state, turn: null };
  if (turn.kind === "hint") return settled;
  // The server numbers the answer after this message and before the reply.
  const seq = turn.afterSeq + 1;
  return addEntry(settled, { eventId: null, seq, kind: "candidate", text: turn.text });
}

function getLastSeq(state: ConversationState): number {
  return state.entries.at(-1)?.seq ?? 0;
}

function findLastMessage(state: ConversationState): Entry | undefined {
  return state.entries.findLast((entry) => entry.kind !== "hint");
}

export function canAnswer(state: ConversationState): boolean {
  return (
    state.connection === "online" &&
    state.outcome === null &&
    state.turn === null &&
    state.draft === null &&
    !state.isEnding &&
    findLastMessage(state)?.kind === "interviewer"
  );
}

export function canRequestHint(state: ConversationState): boolean {
  const question = findLastMessage(state);
  return (
    canAnswer(state) &&
    // The opening question asks about the person, so it has no hint.
    question !== state.entries[0] &&
    state.entries.at(-1) === question &&
    question?.seq !== state.questionWithoutHint
  );
}

export function isAwaitingReply(state: ConversationState): boolean {
  if (state.outcome || state.isReplyFailed) return false;
  if (state.connection !== "online") return false;
  return state.turn ? state.turn.kind !== "hint" : findLastMessage(state)?.kind === "candidate";
}

/** What must be sent again after the server has replayed the conversation. Every frame is safe to repeat. */
export function framesAfterSync(state: ConversationState): ClientFrame[] {
  if (state.connection !== "online" || state.outcome) return [];
  const frames: ClientFrame[] = [];
  if (state.turn && !state.isReplyFailed) frames.push(turnFrame(state.turn));
  if (state.isEnding) frames.push({ type: "end_session" });
  return frames;
}

export function turnFrame(turn: Pick<Turn, "turnId" | "kind" | "text">): ClientFrame {
  switch (turn.kind) {
    case "answer":
      return { type: "candidate_message", turn_id: turn.turnId, text: turn.text };
    case "skip":
      return { type: "skip_question", turn_id: turn.turnId };
    case "hint":
      return { type: "request_hint", turn_id: turn.turnId };
  }
}
