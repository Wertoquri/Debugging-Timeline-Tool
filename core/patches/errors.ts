import { Tracker } from "../tracker";

let errorListenerAttached = false;
let unhandledRejectionListenerAttached = false;
let trackerInstance: Tracker | null = null;

export function patchErrors(tracker: Tracker): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  trackerInstance = tracker;

  if (!errorListenerAttached) {
    window.addEventListener("error", handleErrorEvent, true);
    errorListenerAttached = true;
  }

  if (!unhandledRejectionListenerAttached) {
    window.addEventListener(
      "unhandledrejection",
      handleUnhandledRejection,
      true,
    );
    unhandledRejectionListenerAttached = true;
  }

  // Note: console.error tracking disabled to avoid infinite loops with React warnings

  console.log("[AutoTracker] Error tracking enabled");

  return () => {
    if (errorListenerAttached) {
      window.removeEventListener("error", handleErrorEvent, true);
      errorListenerAttached = false;
    }
    if (unhandledRejectionListenerAttached) {
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection,
        true,
      );
      unhandledRejectionListenerAttached = false;
    }
    console.log("[AutoTracker] Error tracking disabled");
  };
}

function handleErrorEvent(event: ErrorEvent): void {
  if (!trackerInstance) return;

  // Skip errors from the tracker itself
  if (event.filename?.includes("debug-timeline")) return;

  trackerInstance.logEvent(
    "error",
    {
      source: "global_error",
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      error: event.error
        ? {
            name: event.error.name,
            message: event.error.message,
            stack: event.error.stack,
          }
        : null,
    },
    {
      source: "window.onerror",
      severity: "error",
    },
  );
}

function handleUnhandledRejection(event: PromiseRejectionEvent): void {
  if (!trackerInstance) return;

  const reason = event.reason;

  trackerInstance.logEvent(
    "error",
    {
      source: "unhandledrejection",
      reason:
        reason instanceof Error
          ? {
              name: reason.name,
              message: reason.message,
              stack: reason.stack,
            }
          : String(reason),
    },
    {
      source: "unhandledrejection",
      severity: "error",
    },
  );
}

export function captureError(error: Error, context?: string): void {
  if (!trackerInstance) return;

  trackerInstance.logEvent(
    "error",
    {
      source: "manual",
      context,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
    },
    {
      source: "manual",
      severity: "error",
    },
  );
}
