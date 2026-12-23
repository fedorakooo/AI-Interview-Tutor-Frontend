import { describe, expect, it } from "vitest";
import {
  canAnswer,
  canRequestHint,
  framesAfterSync,
  initialConversation,
  isAwaitingReply,
  MAX_ATTEMPTS,
  reduceConversation,
  type ConversationEvent,
  type ConversationState,
  type ErrorCode,
  type ServerFrame,
  type Turn,
} from "./conversation";

const frame = (value: ServerFrame): ConversationEvent => ({ type: "frame", frame: value });
const ready = frame({
  type: "ready",
  protocol_version: 1,
  attempt_id: "session",
  language: "en",
  question_count: 5,
  duration_minutes: 30,
  last_event_id: null,
});
const pong = frame({ type: "pong" });
const entry = (seq: number, role: "interviewer" | "candidate", text: string) =>
  frame({
    type: "transcript_entry",
    event_id: `event-${seq}`,
    seq,
    role,
    text,
    occurred_at: "2026-12-01T10:00:00Z",
  });
const reply = (seq: number, turnId: string, text: string) =>
  frame({
    type: "interviewer_message_completed",
    turn_id: turnId,
    message_id: `event-${seq}`,
    event_id: `event-${seq}`,
    seq,
    text,
  });
const hint = (seq: number, turnId: string) =>
  frame({ type: "hint", turn_id: turnId, event_id: `event-${seq}`, seq, text: "Think of locks" });
const error = (code: ErrorCode, retryable = false) =>
  frame({ type: "error", code, message: "", retryable });
const sent = (turnId: string, kind: Turn["kind"], text = ""): ConversationEvent => ({
  type: "turn_sent",
  turn: { turnId, kind, text },
});
const lost: ConversationEvent = { type: "lost" };
const connecting: ConversationEvent = { type: "connecting" };

const run = (events: ConversationEvent[], state = initialConversation): ConversationState =>
  events.reduce(reduceConversation, state);
const texts = (state: ConversationState) => state.entries.map(({ text }) => text);

/** The introduction, the answer to it and the first technical question. */
const talking = run([
  ready,
  pong,
  reply(2, "opening", "Tell me about yourself"),
  sent("turn-1", "answer", "I write Python"),
  reply(4, "turn-1", "What is a GIL?"),
]);

describe("a conversation", () => {
  it("waits for the end of the replay before the first answer", () => {
    const replaying = run([ready, entry(2, "interviewer", "Hello")]);
    expect(replaying.connection).toBe("connecting");
    expect(canAnswer(replaying)).toBe(false);
    expect(canAnswer(run([pong], replaying))).toBe(true);
  });

  it("joins the pieces of a reply and replaces them with the whole message", () => {
    const started = frame({
      type: "interviewer_message_started",
      turn_id: "t",
      message_id: "event-2",
    });
    const delta = (text: string) =>
      frame({
        type: "interviewer_message_delta",
        turn_id: "t",
        message_id: "event-2",
        delta: text,
      });
    const streaming = run([ready, pong, started, delta("Hel"), delta("lo")]);
    expect(streaming.draft?.text).toBe("Hello");

    const done = run([reply(2, "t", "Hello!")], streaming);
    expect(done.draft).toBeNull();
    expect(texts(done)).toEqual(["Hello!"]);
  });

  it("puts the own answer before the reply to it", () => {
    expect(texts(talking)).toEqual(["Tell me about yourself", "I write Python", "What is a GIL?"]);
    expect(talking.turn).toBeNull();
    expect(talking.lastEvent).toEqual({ id: "event-4", seq: 4 });
  });

  it("takes one answer at a time", () => {
    const state = run([sent("turn-2", "answer", "A lock"), sent("turn-3", "answer", "Again")], talking);
    expect(state.turn?.turnId).toBe("turn-2");
    expect(isAwaitingReply(state)).toBe(true);
  });

  it("ignores an event that it already has", () => {
    const state = run([reply(4, "turn-1", "What is a GIL?"), entry(4, "interviewer", "x")], talking);
    expect(state.entries).toHaveLength(3);
  });

  it("finishes and ignores a later loss of the connection", () => {
    const completed = frame({ type: "session_completed", event_id: "event-9", seq: 9 });
    const state = run([completed, lost], talking);
    expect(state.outcome).toEqual({ kind: "completed" });
  });
});

describe("a restored conversation", () => {
  it("shows the whole transcript once after a reload", () => {
    const replay = [
      entry(2, "interviewer", "Tell me about yourself"),
      entry(3, "candidate", "I write Python"),
      entry(4, "interviewer", "What is a GIL?"),
    ];
    expect(texts(run([ready, ...replay, pong]))).toEqual(texts(talking));
  });

  it("has no duplicates when the server replays everything into a live state", () => {
    const state = run(
      [
        lost,
        connecting,
        ready,
        entry(2, "interviewer", "Tell me about yourself"),
        entry(3, "candidate", "I write Python"),
        entry(4, "interviewer", "What is a GIL?"),
        pong,
      ],
      talking,
    );
    expect(texts(state)).toEqual(texts(talking));
    expect(state.entries.every(({ eventId }) => eventId !== null)).toBe(true);
  });

  it("sends an answer again with the same id when the server did not get it", () => {
    const state = run([sent("turn-2", "answer", "A lock"), lost, connecting, ready], talking);
    expect(framesAfterSync(state)).toEqual([]);
    expect(framesAfterSync(run([pong], state))).toEqual([
      { type: "candidate_message", turn_id: "turn-2", text: "A lock" },
    ]);
  });

  it("does not repeat an answer that the server has stored", () => {
    const state = run(
      [
        sent("turn-2", "answer", "A lock"),
        lost,
        connecting,
        ready,
        entry(5, "candidate", "A lock"),
        reply(6, "turn-2", "Next question"),
        pong,
      ],
      talking,
    );
    expect(framesAfterSync(state)).toEqual([]);
    expect(texts(state).slice(-2)).toEqual(["A lock", "Next question"]);
    expect(canAnswer(state)).toBe(true);
  });

  it("keeps two skipped questions apart, although their texts are equal", () => {
    const skipped = run(
      [sent("turn-2", "skip", "I don't know"), reply(6, "turn-2", "Another question")],
      talking,
    );
    const state = run(
      [
        sent("turn-3", "skip", "I don't know"),
        lost,
        connecting,
        ready,
        entry(7, "candidate", "I don't know"),
        reply(8, "turn-3", "The last question"),
        pong,
      ],
      skipped,
    );
    expect(state.turn).toBeNull();
    expect(texts(state).slice(-4)).toEqual([
      "I don't know",
      "Another question",
      "I don't know",
      "The last question",
    ]);
  });

  it("returns the text when another tab has answered the question", () => {
    const state = run(
      [
        sent("turn-2", "answer", "A lock"),
        lost,
        connecting,
        ready,
        entry(5, "candidate", "Something else"),
        reply(6, "other", "Next question"),
        pong,
      ],
      talking,
    );
    expect(state.undelivered).toBe("A lock");
    expect(framesAfterSync(state)).toEqual([]);
  });

  it("drops a hint request for a question that has changed", () => {
    const state = run(
      [
        sent("turn-2", "hint"),
        lost,
        connecting,
        ready,
        entry(5, "candidate", "From another tab"),
        entry(6, "interviewer", "Next question"),
        pong,
      ],
      talking,
    );
    expect(state.turn).toBeNull();
  });

  it("repeats the wish to end the interview", () => {
    const state = run([{ type: "end_requested" }, lost, connecting, ready, pong], talking);
    expect(framesAfterSync(state)).toEqual([{ type: "end_session" }]);
  });

  it("drops the unfinished piece of a reply", () => {
    const started = frame({ type: "interviewer_message_started", turn_id: "t", message_id: "m" });
    expect(run([started, lost], talking).draft).toBeNull();
  });

  it("counts the attempts, forgets them after a success and gives up at the limit", () => {
    const failing = run([lost, connecting, lost], talking);
    expect(failing.attempts).toBe(2);
    expect(run([connecting, ready, pong], failing).attempts).toBe(0);

    const tired = run(Array.from({ length: MAX_ATTEMPTS + 1 }, () => lost), talking);
    expect(tired.outcome).toEqual({ kind: "stopped", reason: "unreachable" });
    expect(run([{ type: "resume_requested" }], tired)).toMatchObject({ outcome: null, attempts: 0 });
  });
});

describe("hints", () => {
  it("shows a hint and allows only one for a question", () => {
    expect(canRequestHint(talking)).toBe(true);
    const state = run([sent("turn-2", "hint"), hint(5, "turn-2")], talking);
    expect(state.turn).toBeNull();
    expect(state.entries.at(-1)).toMatchObject({ kind: "hint", text: "Think of locks" });
    expect(canRequestHint(state)).toBe(false);
    expect(canAnswer(state)).toBe(true);
  });

  it("has none for the opening question", () => {
    expect(canRequestHint(run([ready, pong, reply(2, "opening", "Hello")]))).toBe(false);
  });

  it("stays off until the next question after a refusal", () => {
    const refused = run([sent("turn-2", "hint"), error("hint_unavailable")], talking);
    expect(refused.notice).toBe("hint_unavailable");
    expect(canRequestHint(refused)).toBe(false);
    const next = run([sent("turn-3", "answer", "A lock"), reply(6, "turn-3", "Next")], refused);
    expect(canRequestHint(next)).toBe(true);
  });
});

describe("errors", () => {
  it.each([
    ["session_expired", "expired"],
    ["assessment_not_ready", "expired"],
    ["session_failed", "failed"],
    ["session_abandoned", "abandoned"],
    ["session_replaced", "replaced"],
    ["unsupported_protocol_version", "outdated"],
  ] as const)("%s stops the conversation", (code, reason) => {
    expect(run([error(code)], talking).outcome).toEqual({ kind: "stopped", reason });
  });

  it("stops without a reconnect after the close code of a replaced connection", () => {
    const state = run([{ type: "lost", closeCode: 4409 }], talking);
    expect(state.outcome).toEqual({ kind: "stopped", reason: "replaced" });
  });

  it("reconnects when the previous connection still holds the interview", () => {
    const state = run([sent("turn-2", "answer", "A lock"), error("session_busy", true)], talking);
    expect(state.connection).toBe("lost");
    expect(state.turn?.turnId).toBe("turn-2");
  });

  it("offers a retry when the reply has failed and keeps the answer", () => {
    const failed = run([sent("turn-2", "answer", "A lock"), error("internal_error", true)], talking);
    expect(failed.isReplyFailed).toBe(true);
    expect(isAwaitingReply(failed)).toBe(false);
    const state = run(
      [connecting, ready, entry(5, "candidate", "A lock"), reply(6, "turn-2", "Next"), pong],
      failed,
    );
    expect(state.isReplyFailed).toBe(false);
    expect(texts(state).slice(-2)).toEqual(["A lock", "Next"]);
  });

  it("does not repeat an answer in the connection where the reply has failed", () => {
    const state = run(
      [
        sent("turn-2", "answer", "A lock"),
        lost,
        connecting,
        ready,
        error("internal_error", true),
        pong,
      ],
      talking,
    );
    expect(framesAfterSync(state)).toEqual([]);
  });

  it.each(["turn_conflict", "invalid_message"] as const)("%s returns the text", (code) => {
    const state = run([sent("turn-2", "answer", "A lock"), error(code)], talking);
    expect(state).toMatchObject({ turn: null, undelivered: "A lock", notice: "not_accepted" });
  });

  it("only cancels the hint when a hint fails", () => {
    const state = run([sent("turn-2", "hint"), error("internal_error", true)], talking);
    expect(state).toMatchObject({ turn: null, isReplyFailed: false, notice: "hint_failed" });
    expect(canRequestHint(state)).toBe(true);
  });
});
