import { Tracker } from "../tracker";

let originalSetTimeout: typeof setTimeout | null = null;
let originalSetInterval: typeof setInterval | null = null;
let originalClearTimeout: typeof clearTimeout | null = null;
let originalClearInterval: typeof clearInterval | null = null;
let trackerInstance: Tracker | null = null;

export function patchAsyncOperations(tracker: Tracker): () => void {
  if (typeof window === "undefined" && typeof globalThis === "undefined") {
    return () => {};
  }

  trackerInstance = tracker;

  // Only patch setTimeout and setInterval - skip clearTimeout/clearInterval to reduce noise
  const unpatchTimeout = patchTimeoutFunctions(tracker);
  // Skip promise patching - too verbose for normal debugging
  // const unpatchPromise = patchPromise(tracker);
  const unpatchMutationObserver = patchMutationObserver(tracker);

  console.log("[AutoTracker] Async operations tracking enabled");

  return () => {
    unpatchTimeout();
    // unpatchPromise();
    unpatchMutationObserver();
    console.log("[AutoTracker] Async operations tracking disabled");
  };
}

function patchTimeoutFunctions(tracker: Tracker): () => void {
  const globalObj = typeof window !== "undefined" ? window : globalThis;

  originalSetTimeout = globalObj.setTimeout;
  originalSetInterval = globalObj.setInterval;
  originalClearTimeout = globalObj.clearTimeout;
  originalClearInterval = globalObj.clearInterval;

  globalObj.setTimeout = function (
    callback: (...args: unknown[]) => void,
    delay?: number,
    ...args: unknown[]
  ): number {
    const timerId = originalSetTimeout!(callback, delay, ...args);

    tracker.logEvent(
      "async",
      {
        operation: "setTimeout",
        timerId,
        delay: delay || 0,
        callback: callback.name ? `[Function: ${callback.name}]` : "anonymous",
      },
      {
        source: "setTimeout",
      },
    );

    return timerId;
  } as typeof setTimeout;

  globalObj.setInterval = function (
    callback: (...args: unknown[]) => void,
    delay?: number,
    ...args: unknown[]
  ): number {
    const timerId = originalSetInterval!(callback, delay, ...args);

    tracker.logEvent(
      "async",
      {
        operation: "setInterval",
        timerId,
        delay: delay || 0,
        callback: callback.name ? `[Function: ${callback.name}]` : "anonymous",
      },
      {
        source: "setInterval",
      },
    );

    return timerId;
  } as typeof setInterval;

  globalObj.clearTimeout = function (timerId: number): void {
    // Skip logging clearTimeout to reduce noise
    // tracker.logEvent("async", {
    //   operation: "clearTimeout",
    //   timerId,
    // });
    return originalClearTimeout!(timerId);
  } as typeof clearTimeout;

  globalObj.clearInterval = function (timerId: number): void {
    // Skip logging clearInterval to reduce noise
    // tracker.logEvent("async", {
    //   operation: "clearInterval",
    //   timerId,
    // });
    return originalClearInterval!(timerId);
  } as typeof clearInterval;

  return () => {
    const globalObj = typeof window !== "undefined" ? window : globalThis;
    if (originalSetTimeout) {
      globalObj.setTimeout = originalSetTimeout;
      originalSetTimeout = null;
    }
    if (originalSetInterval) {
      globalObj.setInterval = originalSetInterval;
      originalSetInterval = null;
    }
    if (originalClearTimeout) {
      globalObj.clearTimeout = originalClearTimeout;
      originalClearTimeout = null;
    }
    if (originalClearInterval) {
      globalObj.clearInterval = originalClearInterval;
      originalClearInterval = null;
    }
  };
}

function patchPromise(tracker: Tracker): () => void {
  if (typeof Promise === "undefined") {
    return () => {};
  }

  const originalPromise = Promise;

  const TrackedPromise = function <T>(
    executor: (
      resolve: (value: T | PromiseLike<T>) => void,
      reject: (reason?: unknown) => void,
    ) => void,
  ) {
    const promiseId = `${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 5)}`;
    const startTime = performance.now();

    tracker.logEvent(
      "async",
      {
        operation: "promise_created",
        promiseId,
      },
      {
        source: "Promise",
      },
    );

    const wrappedExecutor: typeof executor = (resolve, reject) => {
      try {
        executor(
          (value) => {
            const duration = performance.now() - startTime;
            tracker.logEvent("async", {
              operation: "promise_resolved",
              promiseId,
              duration: Math.round(duration),
            });
            resolve(value);
          },
          (reason) => {
            const duration = performance.now() - startTime;
            tracker.logEvent(
              "error",
              {
                operation: "promise_rejected",
                promiseId,
                reason:
                  reason instanceof Error ? reason.message : String(reason),
                duration: Math.round(duration),
              },
              {
                severity: "error",
              },
            );
            reject(reason);
          },
        );
      } catch (error) {
        const duration = performance.now() - startTime;
        tracker.logEvent(
          "error",
          {
            operation: "promise_executor_error",
            promiseId,
            error: error instanceof Error ? error.message : String(error),
            duration: Math.round(duration),
          },
          {
            severity: "error",
          },
        );
        throw error;
      }
    };

    return new originalPromise(wrappedExecutor);
  } as typeof Promise;

  // Preserve static methods
  TrackedPromise.resolve = originalPromise.resolve.bind(originalPromise);
  TrackedPromise.reject = originalPromise.reject.bind(originalPromise);
  TrackedPromise.all = originalPromise.all.bind(originalPromise);
  TrackedPromise.race = originalPromise.race.bind(originalPromise);
  TrackedPromise.allSettled = originalPromise.allSettled.bind(originalPromise);
  TrackedPromise.any = originalPromise.any.bind(originalPromise);

  // Preserve prototype
  Object.setPrototypeOf(TrackedPromise, originalPromise);
  TrackedPromise.prototype = originalPromise.prototype;

  // Patch then/catch/finally
  const originalThen = originalPromise.prototype.then;
  const originalCatch = originalPromise.prototype.catch;
  const originalFinally = originalPromise.prototype.finally;

  originalPromise.prototype.then = function <T, U>(
    this: Promise<T>,
    onFulfilled?: (value: T) => U | PromiseLike<U>,
    onRejected?: (reason: unknown) => U | PromiseLike<U>,
  ): Promise<U> {
    const startTime = performance.now();

    return originalThen.call(
      this,
      onFulfilled
        ? (value) => {
            const duration = performance.now() - startTime;
            tracker.logEvent("async", {
              operation: "then_callback",
              callback: onFulfilled.name || "anonymous",
              duration: Math.round(duration),
            });
            return onFulfilled(value);
          }
        : undefined,
      onRejected
        ? (reason) => {
            const duration = performance.now() - startTime;
            tracker.logEvent("async", {
              operation: "catch_callback",
              callback: onRejected.name || "anonymous",
              duration: Math.round(duration),
            });
            return onRejected(reason);
          }
        : undefined,
    );
  };

  originalPromise.prototype.catch = function <T>(
    this: Promise<T>,
    onRejected?: (reason: unknown) => T | PromiseLike<T>,
  ): Promise<T> {
    const startTime = performance.now();

    return originalCatch.call(
      this,
      onRejected
        ? (reason) => {
            const duration = performance.now() - startTime;
            tracker.logEvent("async", {
              operation: "catch_callback",
              callback: onRejected.name || "anonymous",
              duration: Math.round(duration),
            });
            return onRejected(reason);
          }
        : undefined,
    );
  };

  originalPromise.prototype.finally = function <T>(
    this: Promise<T>,
    onFinally?: () => void,
  ): Promise<T> {
    return originalFinally.call(this, () => {
      tracker.logEvent("async", {
        operation: "finally_callback",
        callback: onFinally?.name || "anonymous",
      });
      return onFinally?.();
    });
  };

  // Replace global Promise
  Object.defineProperty(globalThis, "Promise", {
    value: TrackedPromise,
    configurable: true,
    writable: true,
  });

  return () => {
    Object.defineProperty(globalThis, "Promise", {
      value: originalPromise,
      configurable: true,
      writable: true,
    });
  };
}

function patchMutationObserver(tracker: Tracker): () => void {
  if (
    typeof window === "undefined" ||
    typeof MutationObserver === "undefined"
  ) {
    return () => {};
  }

  const originalObserver = window.MutationObserver;

  window.MutationObserver = class extends originalObserver {
    constructor(callback: MutationCallback) {
      const wrappedCallback = (mutations: MutationRecord[]) => {
        tracker.logEvent("async", {
          operation: "MutationObserver",
          mutationCount: mutations.length,
          types: mutations.map((m) => m.type).slice(0, 10),
        });
        callback(mutations);
      };
      super(wrappedCallback);
    }
  } as typeof MutationObserver;

  console.log("[AutoTracker] MutationObserver patched");

  return () => {
    window.MutationObserver = originalObserver;
    console.log("[AutoTracker] MutationObserver unpatched");
  };
}

export function trackPromise<T>(
  promise: Promise<T>,
  tracker: Tracker,
  name = "anonymous",
): Promise<T> {
  const startTime = performance.now();
  const promiseId = `${name}-${Date.now().toString(36)}`;

  tracker.logEvent("async", {
    operation: "tracked_promise_created",
    promiseId,
    name,
  });

  return promise
    .then((value) => {
      const duration = performance.now() - startTime;
      tracker.logEvent("async", {
        operation: "tracked_promise_resolved",
        promiseId,
        name,
        duration: Math.round(duration),
      });
      return value;
    })
    .catch((reason) => {
      const duration = performance.now() - startTime;
      tracker.logEvent(
        "error",
        {
          operation: "tracked_promise_rejected",
          promiseId,
          name,
          reason: reason instanceof Error ? reason.message : String(reason),
          duration: Math.round(duration),
        },
        {
          severity: "error",
        },
      );
      throw reason;
    });
}
