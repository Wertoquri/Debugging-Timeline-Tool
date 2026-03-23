import { DebugEvent, EventType, StateSnapshot } from "./types";

export class EventRecorder {
  private events: DebugEvent[] = [];
  private stateSnapshots: StateSnapshot[] = [];
  private isRecording = false;
  private listeners: ((event: DebugEvent) => void)[] = [];
  private originalFetch?: typeof fetch;
  private globalState: Record<string, unknown> = {};

  generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  start(): void {
    if (this.isRecording) return;
    this.isRecording = true;
    this.events = [];
    this.stateSnapshots = [];
    this.interceptFetch();
    this.interceptErrors();
  }

  stop(): void {
    if (!this.isRecording) return;
    this.isRecording = false;
    this.restoreFetch();
  }

  private notify(event: DebugEvent): void {
    this.listeners.forEach((listener) => listener(event));
  }

  logEvent(type: EventType, payload: DebugEvent["payload"]): DebugEvent {
    const event: DebugEvent = {
      id: this.generateId(),
      timestamp: Date.now(),
      type,
      payload,
    };
    this.events.push(event);
    this.notify(event);
    return event;
  }

  recordFunctionCall(
    name: string,
    args?: unknown[],
    result?: unknown,
  ): DebugEvent {
    return this.logEvent("function", { name, data: { args, result } });
  }

  recordStateChange(
    name: string,
    prevState: unknown,
    nextState: unknown,
  ): DebugEvent {
    return this.logEvent("state", { name, prevState, nextState });
  }

  recordApiCall(
    url: string,
    method: string,
    status?: number,
    data?: unknown,
  ): DebugEvent {
    return this.logEvent("api", { url, method, status, data });
  }

  recordError(error: Error, context?: string): DebugEvent {
    return this.logEvent("error", {
      name: context || error.name,
      error: error.message,
      data: { stack: error.stack },
    });
  }

  setState(key: string, value: unknown): void {
    const prevState = this.globalState[key];
    this.globalState[key] = value;
    this.recordStateChange(key, prevState, value);
    this.takeSnapshot();
  }

  getState(): Record<string, unknown> {
    return { ...this.globalState };
  }

  private takeSnapshot(): void {
    const lastEvent = this.events[this.events.length - 1];
    if (lastEvent) {
      this.stateSnapshots.push({
        eventId: lastEvent.id,
        timestamp: lastEvent.timestamp,
        state: { ...this.globalState },
      });
    }
  }

  getStateAt(timestamp: number): Record<string, unknown> {
    const snapshot = this.stateSnapshots
      .slice()
      .reverse()
      .find((s) => s.timestamp <= timestamp);
    return snapshot ? snapshot.state : {};
  }

  getEvents(): DebugEvent[] {
    return [...this.events];
  }

  getEventAt(index: number): DebugEvent | null {
    return this.events[index] || null;
  }

  clear(): void {
    this.events = [];
    this.stateSnapshots = [];
    this.globalState = {};
  }

  export(): string {
    return JSON.stringify(
      { events: this.events, snapshots: this.stateSnapshots },
      null,
      2,
    );
  }

  import(json: string): void {
    const data = JSON.parse(json);
    this.events = data.events || [];
    this.stateSnapshots = data.snapshots || [];
  }

  subscribe(callback: (event: DebugEvent) => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  private interceptFetch(): void {
    if (typeof window === "undefined" || !window.fetch) return;

    this.originalFetch = window.fetch;
    const recorder = this;

    window.fetch = function (...args) {
      const [input, init] = args;
      const url = typeof input === "string" ? input : (input as Request).url;
      const method = (init?.method || "GET") as string;

      const startTime = Date.now();

      return recorder
        .originalFetch!.apply(window, args as [RequestInfo | URL, RequestInit?])
        .then((response) => {
          recorder.recordApiCall(url, method, response.status);
          return response;
        })
        .catch((error) => {
          recorder.recordApiCall(url, method, 0, { error: error.message });
          throw error;
        });
    } as typeof fetch;
  }

  private restoreFetch(): void {
    if (this.originalFetch && typeof window !== "undefined") {
      window.fetch = this.originalFetch;
      this.originalFetch = undefined;
    }
  }

  private interceptErrors(): void {
    if (typeof window === "undefined") return;

    window.addEventListener("error", (event) => {
      this.recordError(
        event.error || new Error(event.message || "Unknown error"),
        event.filename || "global",
      );
    });

    window.addEventListener("unhandledrejection", (event) => {
      this.recordError(
        event.reason instanceof Error
          ? event.reason
          : new Error(String(event.reason)),
        "unhandledrejection",
      );
    });
  }
}
