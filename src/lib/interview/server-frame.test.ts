import { afterEach, expect, it, vi } from "vitest";
import { parseFrame } from "./server-frame";

afterEach(() => vi.restoreAllMocks());

it("identifies invalid protocol fields without logging the rejected values", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const frame = {
    type: "session_completed",
    event_id: "private identifier",
    text: "private answer",
    token: "private token",
  };
  expect(parseFrame(JSON.stringify(frame))).toBeNull();
  expect(warn.mock.calls).toEqual([
    ["Invalid interview frame", "event_id: invalid_format, seq: invalid_type"],
  ]);
});

it("never includes unknown message types, JSON fragments or binary data", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  for (const data of ['{"type":"private type"}', '["private fragment"', new Uint8Array([42]), "null"]) {
    expect(parseFrame(data)).toBeNull();
  }
  expect(warn.mock.calls).toEqual([
    ["Invalid interview frame", "type: invalid_union"],
    ["Invalid interview frame", "invalid_json"],
    ["Invalid interview frame", "not_text"],
    ["Invalid interview frame", "frame: invalid_type"],
  ]);
});

it("accepts valid frames with no diagnostic", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(parseFrame('{"type":"pong"}')).toEqual({ type: "pong" });
  expect(warn).not.toHaveBeenCalled();
});
