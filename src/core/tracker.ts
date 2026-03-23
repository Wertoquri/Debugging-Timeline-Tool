import { CircularBuffer } from "./utils/CircularBuffer";
import { RateLimiter } from "./utils/throttle";
import { safeSerialize } from "./utils/serialize";
import { generateUid } from "./utils/uid";

export type EventType = "state" | "function" | "api" | "error" | "async";

export interface RuntimeEvent {
  id: string;
  timestamp: number;
  type: EventType;
  payload: Record<string, unknown>;
  metadata?: {
    source?: string;
    duration?: number;
    severity?: "info" | "warning" | "error";
  };
}

export type EventSubscriber = (event: RuntimeEvent) => void;

export interface TrackerConfig {
  maxEvents?: number;
  throttleMs?: number;
  enableRateLimiting?: boolean;
  rateLimitMax?: number;
  rateLimitWindow?: number;
}

const DEFAULT_CONFIG: Required<TrackerConfig> = {
  maxEvents: 10000,
  throttleMs: 16, // ~60fps
  enableRateLimiting: true,
  rateLimitMax: 100,
  rateLimitWindow: 1000,
};

export class Tracker {
  private events: CircularBuffer<RuntimeEvent>;
  private subscribers: Map<number, EventSubscriber>;
  private subscriberId = 0;
  private enabled = false;
  private config: Required<TrackerConfig>;
  private rateLimiter: RateLimiter;
  private throttledNotify: (event: RuntimeEvent) => void;
  private eventCounts: Map<EventType, number> = new Map();
  private startTime = Date.now();

  constructor(config: TrackerConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.events = new CircularBuffer(this.config.maxEvents);
    this.subscribers = new Map();
    this.rateLimiter = new RateLimiter(
      this.config.rateLimitMax,
      this.config.rateLimitWindow,
    );

    this.throttledNotify = this.throttleNotifyImpl();
  }

  enable(): void {
    if (this.enabled) return;
    this.enabled = true;
    this.startTime = Date.now();
    console.log("[AutoTracker] Enabled");
  }

  disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    console.log("[AutoTracker] Disabled");
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  logEvent(
    type: EventType,
    payload: Record<string, unknown>,
    metadata?: RuntimeEvent["metadata"],
  ): RuntimeEvent | null {
    if (!this.enabled) return null;

    // Rate limiting for high-frequency events
    if (this.config.enableRateLimiting && !this.rateLimiter.shouldAllow(type)) {
      return null;
    }

    const event: RuntimeEvent = {
      id: generateUid(),
      timestamp: Date.now(),
      type,
      payload: safeSerialize(payload) as Record<string, unknown>,
      metadata,
    };

    // Track event counts
    const count = this.eventCounts.get(type) || 0;
    this.eventCounts.set(type, count + 1);

    this.events.push(event);
    this.throttledNotify(event);

    return event;
  }

  private throttleNotifyImpl(): (event: RuntimeEvent) => void {
    let lastEvent: RuntimeEvent | null = null;
    let pending = false;

    const flush = () => {
      if (lastEvent) {
        this.subscribers.forEach((cb) => {
          try {
            cb(lastEvent!);
          } catch (err) {
            console.error("[AutoTracker] Subscriber error:", err);
          }
        });
        lastEvent = null;
        pending = false;
      }
    };

    return (event: RuntimeEvent) => {
      lastEvent = event;
      if (!pending) {
        pending = true;
        setTimeout(flush, this.config.throttleMs);
      }
    };
  }

  subscribe(callback: EventSubscriber): () => void {
    const id = this.subscriberId++;
    this.subscribers.set(id, callback);

    // Return unsubscribe function
    return () => {
      this.subscribers.delete(id);
    };
  }

  getEvents(): RuntimeEvent[] {
    return this.events.getAll();
  }

  getEventsByType(type: EventType): RuntimeEvent[] {
    return this.events.getAll().filter((e) => e.type === type);
  }

  getEventAt(index: number): RuntimeEvent | null {
    return this.events.get(index);
  }

  getEventCount(): number {
    return this.events.getSize();
  }

  getEventCounts(): Map<EventType, number> {
    return new Map(this.eventCounts);
  }

  clear(): void {
    this.events.clear();
    this.eventCounts.clear();
    this.startTime = Date.now();
  }

  export(): string {
    return JSON.stringify(
      {
        events: this.events.getAll(),
        metadata: {
          exportedAt: new Date().toISOString(),
          totalEvents: this.getEventCount(),
          counts: Object.fromEntries(this.eventCounts),
        },
      },
      null,
      2,
    );
  }

  import(json: string): void {
    const data = JSON.parse(json);
    this.events.clear();
    if (data.events) {
      data.events.forEach((event: RuntimeEvent) => {
        this.events.push(event);
        const count = this.eventCounts.get(event.type) || 0;
        this.eventCounts.set(event.type, count + 1);
      });
    }
  }

  getStats(): {
    totalEvents: number;
    eventsPerType: Record<EventType, number>;
    uptime: number;
    eventsPerSecond: number;
  } {
    const uptime = Date.now() - this.startTime;
    const totalEvents = this.getEventCount();

    return {
      totalEvents,
      eventsPerType: {
        state: this.eventCounts.get("state") || 0,
        function: this.eventCounts.get("function") || 0,
        api: this.eventCounts.get("api") || 0,
        error: this.eventCounts.get("error") || 0,
        async: this.eventCounts.get("async") || 0,
      },
      uptime,
      eventsPerSecond: uptime > 0 ? (totalEvents / uptime) * 1000 : 0,
    };
  }

  getFirstEvent(): RuntimeEvent | null {
    return this.events.get(0);
  }

  getLastEvent(): RuntimeEvent | null {
    return this.events.get(this.events.getSize() - 1);
  }

  getEventsInRange(startIndex: number, endIndex: number): RuntimeEvent[] {
    const result: RuntimeEvent[] = [];
    for (let i = startIndex; i <= endIndex; i++) {
      const event = this.events.get(i);
      if (event) result.push(event);
    }
    return result;
  }
}

export const tracker = new Tracker();
export default tracker;
