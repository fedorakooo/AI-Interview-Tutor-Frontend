import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConnectionRefusedError, InterviewConnection, reconnectDelay } from "./connection";

class FakeSocket {
  static readonly OPEN = 1;
  static all: FakeSocket[] = [];
  static get last(): FakeSocket {
    const socket = FakeSocket.all.at(-1);
    if (!socket) throw new Error("No socket");
    return socket;
  }

  readyState = 0;
  sent: { type: string; [key: string]: unknown }[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  close = vi.fn(() => {
    this.readyState = 3;
  });

  constructor(public url: string) {
    FakeSocket.all.push(this);
  }

  send(data: string) {
    this.sent.push(JSON.parse(data));
  }

  open() {
    this.readyState = FakeSocket.OPEN;
    this.onopen?.();
  }

  receive(...frames: object[]) {
    frames.forEach((frame) => this.onmessage?.({ data: JSON.stringify(frame) }));
  }

  drop(code = 1006) {
    this.readyState = 3;
    this.onclose?.({ code });
  }
}

const READY = {
  type: "ready",
  protocol_version: 1,
  attempt_id: "s",
  language: "en",
  question_count: 5,
  duration_minutes: 30,
  last_event_id: null,
};
const PONG = { type: "pong" };
const question = (seq: number, turnId = "opening") => ({
  type: "interviewer_message_completed",
  turn_id: turnId,
  message_id: `event-${seq}`,
  event_id: `event-${seq}`,
  seq,
  text: `Question ${seq}`,
});

const fetchToken = vi.fn<() => Promise<string>>();
let connection: InterviewConnection;

async function settle(ms = 0) {
  await vi.advanceTimersByTimeAsync(ms);
}

async function goOnline() {
  connection.start();
  await settle();
  FakeSocket.last.open();
  FakeSocket.last.receive(READY, question(2), PONG);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", FakeSocket);
  FakeSocket.all = [];
  let count = 0;
  fetchToken.mockReset().mockImplementation(async () => `token-${++count}`);
  connection = new InterviewConnection({ url: "ws://api/api/v1/interview/ws", fetchToken });
});

afterEach(() => {
  connection.dispose();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("InterviewConnection", () => {
  it("sends the token in the first message and never in the address", async () => {
    await goOnline();
    expect(FakeSocket.last.url).toBe("ws://api/api/v1/interview/ws");
    expect(FakeSocket.last.sent).toEqual([
      { type: "hello", protocol_version: 1, token: "token-1", last_event_id: null },
      { type: "ping" },
    ]);
    expect(connection.getState().connection).toBe("online");
  });

  it("returns with a new token, the last event and the same answer", async () => {
    await goOnline();
    connection.answer("My answer");
    const answer = FakeSocket.last.sent.at(-1);
    FakeSocket.last.drop();
    expect(connection.getState().connection).toBe("lost");

    await settle(reconnectDelay(1));
    expect(FakeSocket.all).toHaveLength(2);
    FakeSocket.last.open();
    FakeSocket.last.receive(READY, PONG);
    expect(FakeSocket.last.sent).toEqual([
      { type: "hello", protocol_version: 1, token: "token-2", last_event_id: "event-2" },
      { type: "ping" },
      answer,
    ]);
  });

  it("waits for the network and connects as soon as it is back", async () => {
    await goOnline();
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    window.dispatchEvent(new Event("offline"));
    expect(connection.getState().connection).toBe("lost");
    await settle(120_000);
    expect(fetchToken).toHaveBeenCalledTimes(1);

    online.mockReturnValue(true);
    window.dispatchEvent(new Event("online"));
    await settle();
    expect(fetchToken).toHaveBeenCalledTimes(2);
    online.mockRestore();
  });

  it("does not fight with the tab that has taken the interview", async () => {
    await goOnline();
    FakeSocket.last.drop(4409);
    await settle(120_000);
    expect(FakeSocket.all).toHaveLength(1);

    connection.resume();
    await settle();
    expect(FakeSocket.all).toHaveLength(2);
  });

  it("stops when the server refuses a token for good", async () => {
    fetchToken.mockRejectedValue(new ConnectionRefusedError("finished"));
    connection.start();
    await settle(120_000);
    expect(fetchToken).toHaveBeenCalledTimes(1);
    expect(connection.getState().outcome).toEqual({ kind: "stopped", reason: "finished" });
  });

  it("repeats a failed request for a token", async () => {
    fetchToken.mockRejectedValueOnce(new Error("network"));
    connection.start();
    await settle();
    expect(connection.getState().connection).toBe("lost");
    await settle(reconnectDelay(1));
    expect(FakeSocket.all).toHaveLength(1);
  });

  it("notices a connection that is silently dead", async () => {
    await goOnline();
    await settle(25_000);
    expect(FakeSocket.last.sent.at(-1)).toEqual({ type: "ping" });
    await settle(20_000);
    expect(connection.getState().connection).toBe("lost");
  });

  it("does not take a slow reply for a dead connection", async () => {
    await goOnline();
    connection.answer("My answer");
    await settle(90_000);
    expect(connection.getState().connection).toBe("online");
  });

  it("ignores the events of an old connection", async () => {
    await goOnline();
    const old = FakeSocket.last;
    old.drop();
    await settle(reconnectDelay(1));
    old.receive(question(4));
    old.drop();
    expect(connection.getState().entries).toHaveLength(1);
    expect(connection.getState().connection).toBe("connecting");
  });

  it("closes the socket after the end and opens no other", async () => {
    await goOnline();
    connection.end();
    expect(FakeSocket.last.sent.at(-1)).toEqual({ type: "end_session" });
    FakeSocket.last.receive({ type: "session_completed", event_id: "event-3", seq: 3 });
    expect(FakeSocket.last.close).toHaveBeenCalled();
    await settle(120_000);
    expect(FakeSocket.all).toHaveLength(1);
  });

  it("does nothing after it is disposed", async () => {
    connection.start();
    connection.dispose();
    await settle(120_000);
    expect(FakeSocket.all).toHaveLength(0);
  });
});
