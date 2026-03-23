import { Tracker, tracker, RuntimeEvent, EventType } from "./tracker";
import { patchFetch } from "./patches/fetch";
import { patchErrors } from "./patches/errors";
import { patchAsyncOperations } from "./patches/async";
import {
  createStateTracker,
  trackObject,
  createReactStyleStateTracker,
} from "./patches/state";
import {
  createFunctionTracker,
  trackFunction,
  wrapClass,
} from "./patches/function";

export interface AutoTrackerConfig {
  trackFetch?: boolean;
  trackErrors?: boolean;
  trackAsync?: boolean;
  trackState?: boolean;
  trackFunctions?: boolean;
  maxEvents?: number;
  throttleMs?: number;
  enableRateLimiting?: boolean;
}

export class AutoTracker {
  private tracker: Tracker;
  private unpatchFunctions: Array<() => void> = [];
  private config: Required<AutoTrackerConfig>;
  private enabled = false;
  private functionTracker: ReturnType<typeof createFunctionTracker> | null =
    null;

  constructor(config: AutoTrackerConfig = {}) {
    this.tracker = tracker;
    this.config = {
      trackFetch: config.trackFetch ?? true,
      trackErrors: config.trackErrors ?? true,
      trackAsync: config.trackAsync ?? true,
      trackState: config.trackState ?? false,
      trackFunctions: config.trackFunctions ?? false,
      maxEvents: config.maxEvents ?? 10000,
      throttleMs: config.throttleMs ?? 16,
      enableRateLimiting: config.enableRateLimiting ?? true,
    };
  }

  enable(): void {
    if (this.enabled) {
      console.warn("[AutoTracker] Already enabled");
      return;
    }

    this.enabled = true;
    this.tracker.enable();

    if (this.config.trackFetch) {
      this.unpatchFunctions.push(patchFetch(this.tracker));
    }

    if (this.config.trackErrors) {
      this.unpatchFunctions.push(patchErrors(this.tracker));
    }

    if (this.config.trackAsync) {
      this.unpatchFunctions.push(patchAsyncOperations(this.tracker));
    }

    // Initialize function tracker if enabled
    if (this.config.trackFunctions) {
      this.functionTracker = createFunctionTracker(this.tracker);
    }

    console.log("[AutoTracker] Fully enabled with config:", this.config);
  }

  disable(): void {
    if (!this.enabled) return;

    this.enabled = false;
    this.tracker.disable();

    for (const unpatch of this.unpatchFunctions) {
      try {
        unpatch();
      } catch (err) {
        console.error("[AutoTracker] Unpatch error:", err);
      }
    }

    this.unpatchFunctions = [];
    console.log("[AutoTracker] Disabled");
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  getTracker(): Tracker {
    return this.tracker;
  }

  // State tracking
  createStateTracker = <T extends object>(state: T, name?: string): T => {
    return createStateTracker(this.tracker)(state, name);
  };

  trackObject = <T extends object>(obj: T, name?: string): T => {
    return trackObject(obj, this.tracker, name);
  };

  createReactState = <T extends Record<string, unknown>>(
    initialState: T,
    name?: string,
  ) => {
    return createReactStyleStateTracker(this.tracker, initialState, name);
  };

  // Function tracking
  trackFunction = <T extends (...args: unknown[]) => unknown>(
    fn: T,
    name?: string,
  ): T => {
    return trackFunction(fn, this.tracker, name);
  };

  wrapObject = <T extends object>(obj: T, name?: string): T => {
    if (!this.functionTracker) {
      console.warn("[AutoTracker] Function tracking not enabled");
      return obj;
    }
    return this.functionTracker.wrapObjectMethods(obj, name);
  };

  wrapClass = <T extends new (...args: unknown[]) => unknown>(
    cls: T,
    name?: string,
  ): T => {
    if (!this.functionTracker) {
      console.warn("[AutoTracker] Function tracking not enabled");
      return cls;
    }
    return wrapClass(cls, this.tracker, name);
  };

  // Subscription API
  subscribe = (callback: (event: RuntimeEvent) => void): (() => void) => {
    return this.tracker.subscribe(callback);
  };

  // Event access
  getEvents = () => this.tracker.getEvents();
  getEventAt = (index: number) => this.tracker.getEventAt(index);
  getEventsByType = (type: EventType) => this.tracker.getEventsByType(type);
  getEventCount = () => this.tracker.getEventCount();
  getEventCounts = () => this.tracker.getEventCounts();
  getStats = () => this.tracker.getStats();

  // Export/Import/Clear
  export = () => this.tracker.export();
  import = (json: string) => this.tracker.import(json);
  clear = () => this.tracker.clear();
}

export const autoTracker = new AutoTracker();
export default autoTracker;

// Re-export types and utilities
export { Tracker };
export type { RuntimeEvent, EventType };
export { CircularBuffer } from "./utils/CircularBuffer";
export { throttle, debounce, RateLimiter } from "./utils/throttle";
export { safeSerialize, serializeToJSON } from "./utils/serialize";
