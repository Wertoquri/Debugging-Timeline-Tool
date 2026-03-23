/**
 * Simple initialization script for zero-config setup
 * Drop this into any project to start tracking
 */
import { AutoTracker } from "./core";

// Create and enable auto-tracker with sensible defaults
const tracker = new AutoTracker({
  trackFetch: true,
  trackErrors: true,
  trackAsync: true,
  trackState: false,
  trackFunctions: false,
  maxEvents: 10000,
  throttleMs: 16,
  enableRateLimiting: true,
});

// Enable tracking
tracker.enable();

// Expose globally for debugging
if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>)["debugTimeline"] = tracker;
}

export default tracker;
