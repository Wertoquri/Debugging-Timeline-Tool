/**
 * Throttle utility for high-frequency events
 */
export function throttle<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number
): T {
  let lastCall = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let pendingArgs: unknown[] | null = null;

  const throttled = function (this: unknown, ...args: unknown[]) {
    const now = Date.now();
    const elapsed = now - lastCall;

    if (elapsed >= delay) {
      lastCall = now;
      fn.apply(this, args);
      pendingArgs = null;
    } else {
      pendingArgs = args;
      if (!timeoutId) {
        timeoutId = setTimeout(() => {
          lastCall = Date.now();
          timeoutId = null;
          if (pendingArgs) {
            fn.apply(this, pendingArgs);
            pendingArgs = null;
          }
        }, delay - elapsed);
      }
    }
  } as T;

  throttled.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    pendingArgs = null;
  };

  return throttled;
}

/**
 * Debounce utility
 */
export function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number
): T {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const debounced = function (this: unknown, ...args: unknown[]) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn.apply(this, args);
      timeoutId = null;
    }, delay);
  } as T;

  debounced.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return debounced;
}

/**
 * Rate limiter for event types
 */
export class RateLimiter {
  private limits: Map<string, { count: number; resetTime: number }>;
  private maxEvents: number;
  private windowMs: number;

  constructor(maxEvents: number, windowMs: number) {
    this.maxEvents = maxEvents;
    this.windowMs = windowMs;
    this.limits = new Map();
  }

  shouldAllow(eventType: string): boolean {
    const now = Date.now();
    const record = this.limits.get(eventType);

    if (!record || now > record.resetTime) {
      this.limits.set(eventType, { count: 1, resetTime: now + this.windowMs });
      return true;
    }

    if (record.count >= this.maxEvents) {
      return false;
    }

    record.count++;
    return true;
  }

  reset(eventType?: string): void {
    if (eventType) {
      this.limits.delete(eventType);
    } else {
      this.limits.clear();
    }
  }
}
