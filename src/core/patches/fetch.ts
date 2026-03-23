import { Tracker } from "../tracker";

let originalFetch: typeof fetch | null = null;

export function patchFetch(tracker: Tracker): () => void {
  if (typeof window === "undefined" || !window.fetch) {
    return () => {};
  }

  if (originalFetch) {
    console.warn("[AutoTracker] Fetch already patched");
    return unpatchFetch;
  }

  originalFetch = window.fetch;

  window.fetch = async function (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    const startTime = performance.now();
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : (input as Request).url;
    const method = init?.method || "GET";

    try {
      const response = await originalFetch!.apply(window, [input, init]);
      const duration = performance.now() - startTime;

      // Clone response to read body if needed
      const clonedResponse = response.clone();

      tracker.logEvent(
        "api",
        {
          operation: "fetch",
          url,
          method,
          status: response.status,
          statusText: response.statusText,
          duration: Math.round(duration),
          ok: response.ok,
          contentType: response.headers.get("content-type"),
          contentLength: response.headers.get("content-length"),
        },
        {
          source: "fetch",
          duration: Math.round(duration),
          severity: response.ok ? "info" : "warning",
        },
      );

      return response;
    } catch (error) {
      const duration = performance.now() - startTime;

      tracker.logEvent(
        "error",
        {
          operation: "fetch",
          url,
          method,
          error: error instanceof Error ? error.message : String(error),
          duration: Math.round(duration),
        },
        {
          source: "fetch",
          duration: Math.round(duration),
          severity: "error",
        },
      );

      throw error;
    }
  };

  console.log("[AutoTracker] Fetch patched");
  return unpatchFetch;
}

function unpatchFetch(): void {
  if (originalFetch && typeof window !== "undefined") {
    window.fetch = originalFetch;
    originalFetch = null;
    console.log("[AutoTracker] Fetch unpatched");
  }
}
