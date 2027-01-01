import { z } from "zod";
import { ERROR_CODES, PROTOCOL_VERSION } from "@/lib/contracts/interview-protocol";
import type { ServerFrame } from "./conversation";

const event = { event_id: z.guid(), seq: z.int().positive() };
const message = { turn_id: z.guid(), message_id: z.guid() };

const serverFrame = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("ready"),
    protocol_version: z.literal(PROTOCOL_VERSION),
    attempt_id: z.guid(),
    language: z.string(),
    question_count: z.int(),
    duration_minutes: z.int(),
    last_event_id: z.guid().nullable().default(null),
  }),
  z.object({
    type: z.literal("transcript_entry"),
    ...event,
    role: z.enum(["interviewer", "candidate"]),
    text: z.string(),
    occurred_at: z.iso.datetime({ offset: true }),
  }),
  z.object({ type: z.literal("interviewer_message_started"), ...message }),
  z.object({ type: z.literal("interviewer_message_delta"), ...message, delta: z.string() }),
  z.object({
    type: z.literal("interviewer_message_completed"),
    ...message,
    ...event,
    text: z.string(),
  }),
  z.object({ type: z.literal("hint"), ...event, turn_id: z.guid(), text: z.string() }),
  z.object({ type: z.literal("session_completed"), ...event }),
  z.object({ type: z.literal("pong") }),
  z.object({
    type: z.literal("error"),
    code: z.enum(ERROR_CODES),
    message: z.string(),
    retryable: z.boolean().default(false),
  }),
]);

const protocolFields = new Set(serverFrame.options.flatMap((schema) => Object.keys(schema.shape)));

function rejectFrame(reason: string): null {
  console.warn("Invalid interview frame", reason);
  return null;
}

export function parseFrame(data: unknown): ServerFrame | null {
  if (typeof data !== "string") return rejectFrame("not_text");
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return rejectFrame("invalid_json");
  }
  const result = serverFrame.safeParse(value);
  if (result.success) return result.data;

  // Only schema field names and validation codes are safe to log. Errors may quote personal data.
  const reasons = result.error.issues.map(({ path, code }) => {
    const [field] = path;
    const name = typeof field === "string" && protocolFields.has(field) ? field : "frame";
    return `${name}: ${code}`;
  });
  return rejectFrame(reasons.join(", "));
}
