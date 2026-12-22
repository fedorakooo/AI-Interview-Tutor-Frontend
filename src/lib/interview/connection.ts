import { PROTOCOL_VERSION } from "@/lib/contracts/interview-protocol";
import {
  canAnswer,
  framesAfterSync,
  initialConversation,
  reduceConversation,
  turnFrame,
  type ClientFrame,
  type ConversationEvent,
  type ConversationState,
  type ServerFrame,
  type StopReason,
  type Turn,
} from "./conversation";

/** A refusal that a new token cannot fix. Any other error of `fetchToken` is repeated. */
export class ConnectionRefusedError extends Error {
  constructor(public reason: StopReason) {
    super(reason);
    this.name = "ConnectionRefusedError";
  }
}

export type ConnectionOptions = {
  url: string;
  /** Returns a new token for every connection. */
  fetchToken: () => Promise<string>;
};

const READY_TIMEOUT_MS = 20_000;
const PING_INTERVAL_MS = 25_000;
const PONG_TIMEOUT_MS = 20_000;
/** The server answers a ping only after the reply to the previous command, and a model can need minutes. */
const BUSY_TIMEOUT_MS = 180_000;
const MAX_RECONNECT_DELAY_MS = 30_000;

export function reconnectDelay(attempts: number): number {
  return Math.min(1000 * 2 ** Math.max(0, attempts - 1), MAX_RECONNECT_DELAY_MS);
}

/** Moves frames between the socket and the reducer. Every decision about the conversation is in the reducer. */
export class InterviewConnection {
  private state = initialConversation;
  private readonly listeners = new Set<() => void>();
  private socket: WebSocket | null = null;
  /** Grows with every connection, so late events of an old one are ignored. */
  private generation = 0;
  private isActive = false;
  private isPingSent = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  private silenceTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly options: ConnectionOptions) {}

  readonly getState = (): ConversationState => this.state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  start(): void {
    if (this.isActive) return;
    this.isActive = true;
    window.addEventListener("online", this.handleOnline);
    window.addEventListener("offline", this.handleOffline);
    void this.connect();
  }

  dispose(): void {
    this.isActive = false;
    window.removeEventListener("online", this.handleOnline);
    window.removeEventListener("offline", this.handleOffline);
    this.closeSocket();
  }

  answer(text: string): void {
    this.sendTurn("answer", text);
  }

  skip(text: string): void {
    this.sendTurn("skip", text);
  }

  requestHint(): void {
    this.sendTurn("hint", "");
  }

  end(): void {
    this.dispatch({ type: "end_requested" });
    if (this.state.connection === "online" && this.state.isEnding) this.send({ type: "end_session" });
  }

  /** Ask for the reply again. The server continues from the last stored answer of a new connection. */
  retry(): void {
    this.dispatch({ type: "retry_requested" });
    void this.connect();
  }

  /** Take the interview back from another tab, or try again after too many failures. */
  resume(): void {
    this.dispatch({ type: "resume_requested" });
    void this.connect();
  }

  restoreUndelivered(): void {
    this.dispatch({ type: "undelivered_restored" });
  }

  private async connect(): Promise<void> {
    this.closeSocket();
    if (!this.isActive || this.state.outcome) return;
    const generation = this.generation;
    this.dispatch({ type: "connecting" });

    let token: string;
    try {
      token = await this.options.fetchToken();
    } catch (error) {
      if (generation !== this.generation) return;
      if (error instanceof ConnectionRefusedError) {
        this.dispatch({ type: "refused", reason: error.reason });
      } else {
        this.handleLost();
      }
      return;
    }
    if (generation !== this.generation) return;
    this.open(generation, token);
  }

  private open(generation: number, token: string): void {
    const socket = new WebSocket(this.options.url);
    this.socket = socket;
    this.silenceTimer = setTimeout(() => this.handleLost(), READY_TIMEOUT_MS);

    socket.onopen = () => {
      if (generation !== this.generation) return;
      this.send({
        type: "hello",
        protocol_version: PROTOCOL_VERSION,
        token,
        last_event_id: this.state.lastEvent?.id ?? null,
      });
    };
    socket.onmessage = (message: MessageEvent<unknown>) => {
      if (generation !== this.generation) return;
      const frame = parseFrame(message.data);
      if (frame) this.handleFrame(frame);
    };
    socket.onclose = (event) => {
      if (generation === this.generation) this.handleLost(event.code);
    };
  }

  private handleFrame(frame: ServerFrame): void {
    const wasOnline = this.state.connection === "online";
    this.isPingSent = false;
    this.dispatch({ type: "frame", frame });

    if (this.state.outcome) return this.closeSocket();
    if (this.state.connection === "lost") return this.scheduleReconnect();
    if (frame.type === "ready") this.send({ type: "ping" });
    if (!wasOnline && this.state.connection === "online") {
      framesAfterSync(this.state).forEach((item) => this.send(item));
    }
    // An error before "ready" keeps the first timeout, because the server then closes the connection.
    if (this.state.connection === "online" || frame.type !== "error") this.watchSilence();
  }

  private handleLost(closeCode?: number): void {
    this.dispatch({ type: "lost", closeCode });
    if (this.state.outcome) this.closeSocket();
    else this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    this.closeSocket();
    // Without a network an attempt only costs time. The "online" event starts the next one.
    if (!this.isActive || !navigator.onLine) return;
    this.reconnectTimer = setTimeout(
      () => void this.connect(),
      reconnectDelay(this.state.attempts),
    );
  }

  private readonly handleOnline = (): void => {
    if (this.state.connection === "lost") void this.connect();
  };

  private readonly handleOffline = (): void => {
    if (!this.state.outcome && this.state.connection !== "lost") this.handleLost();
  };

  private watchSilence(): void {
    clearTimeout(this.silenceTimer);
    const isIdle = canAnswer(this.state);
    if (this.isPingSent || !isIdle) {
      const timeout = isIdle ? PONG_TIMEOUT_MS : BUSY_TIMEOUT_MS;
      this.silenceTimer = setTimeout(() => this.handleLost(), timeout);
      return;
    }
    this.silenceTimer = setTimeout(() => {
      this.isPingSent = true;
      this.send({ type: "ping" });
      this.watchSilence();
    }, PING_INTERVAL_MS);
  }

  private sendTurn(kind: Turn["kind"], text: string): void {
    const turn = { turnId: crypto.randomUUID(), kind, text };
    this.dispatch({ type: "turn_sent", turn });
    if (this.state.turn?.turnId !== turn.turnId) return;
    this.send(turnFrame(turn));
    this.watchSilence();
  }

  private send(frame: ClientFrame): void {
    // A frame that is lost here is sent again after the next connection.
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(frame));
  }

  private closeSocket(): void {
    this.generation += 1;
    this.isPingSent = false;
    clearTimeout(this.reconnectTimer);
    clearTimeout(this.silenceTimer);
    this.socket?.close(1000);
    this.socket = null;
  }

  private dispatch(event: ConversationEvent): void {
    const next = reduceConversation(this.state, event);
    if (next === this.state) return;
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }
}

function parseFrame(data: unknown): ServerFrame | null {
  if (typeof data !== "string") return null;
  try {
    const frame: unknown = JSON.parse(data);
    return frame && typeof frame === "object" && "type" in frame ? (frame as ServerFrame) : null;
  } catch {
    return null;
  }
}
