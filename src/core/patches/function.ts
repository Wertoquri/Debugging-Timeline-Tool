import { Tracker } from "../tracker";
import { safeSerialize } from "../utils/serialize";

interface FunctionTrackerOptions {
  trackArguments?: boolean;
  trackReturnValue?: boolean;
  trackThis?: boolean;
  maxArgs?: number;
  skipNative?: boolean;
}

export function createFunctionTracker(
  tracker: Tracker,
  options: FunctionTrackerOptions = {},
): {
  wrapFunction: <T extends (...args: unknown[]) => unknown>(
    fn: T,
    name?: string,
  ) => T;
  wrapObjectMethods: <T extends object>(obj: T, name?: string) => T;
  wrapClass: <T extends new (...args: unknown[]) => unknown>(
    cls: T,
    name?: string,
  ) => T;
} {
  const {
    trackArguments = true,
    trackReturnValue = true,
    trackThis = false,
    maxArgs = 10,
    skipNative = true,
  } = options;

  function wrapFunction<T extends (...args: unknown[]) => unknown>(
    fn: T,
    name = fn.name || "anonymous",
  ): T {
    if (typeof fn !== "function") {
      return fn;
    }

    // Skip if already tracked
    if ((fn as unknown as { __isTracked?: boolean }).__isTracked) {
      return fn;
    }

    // Skip native functions
    if (skipNative && isNativeFunction(fn)) {
      return fn;
    }

    const wrapped = function (this: unknown, ...args: unknown[]) {
      const startTime = performance.now();
      const callId = `${name}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

      // Log function start
      tracker.logEvent(
        "function",
        {
          operation: "call_start",
          callId,
          name,
          arguments: trackArguments
            ? safeSerialize(args.slice(0, maxArgs))
            : "[not tracked]",
          thisContext: trackThis ? safeSerialize(this) : "[not tracked]",
        },
        {
          source: "functionTracker",
        },
      );

      try {
        const result = fn.apply(this, args);

        // Handle promises
        if (result instanceof Promise) {
          return result
            .then((resolvedValue) => {
              const duration = performance.now() - startTime;
              tracker.logEvent("function", {
                operation: "call_end",
                callId,
                name,
                async: true,
                returnValue: trackReturnValue
                  ? safeSerialize(resolvedValue)
                  : "[not tracked]",
                duration: Math.round(duration),
              });
              return resolvedValue;
            })
            .catch((error) => {
              const duration = performance.now() - startTime;
              tracker.logEvent(
                "error",
                {
                  operation: "call_error",
                  callId,
                  name,
                  async: true,
                  error: error instanceof Error ? error.message : String(error),
                  duration: Math.round(duration),
                },
                {
                  severity: "error",
                },
              );
              throw error;
            });
        }

        // Sync function
        const duration = performance.now() - startTime;
        tracker.logEvent("function", {
          operation: "call_end",
          callId,
          name,
          async: false,
          returnValue: trackReturnValue
            ? safeSerialize(result)
            : "[not tracked]",
          duration: Math.round(duration),
        });

        return result;
      } catch (error) {
        const duration = performance.now() - startTime;
        tracker.logEvent(
          "error",
          {
            operation: "call_error",
            callId,
            name,
            async: false,
            error: error instanceof Error ? error.message : String(error),
            duration: Math.round(duration),
          },
          {
            severity: "error",
          },
        );
        throw error;
      }
    } as T;

    // Mark as tracked
    (wrapped as unknown as { __isTracked: boolean }).__isTracked = true;
    (wrapped as unknown as { __originalFunction: T }).__originalFunction = fn;

    // Preserve function name
    Object.defineProperty(wrapped, "name", {
      value: name,
      configurable: true,
      writable: false,
    });

    // Preserve prototype
    Object.setPrototypeOf(wrapped, fn);

    // Copy properties
    for (const key of Object.keys(fn)) {
      try {
        (wrapped as unknown as Record<string, unknown>)[key] = (
          fn as unknown as Record<string, unknown>
        )[key];
      } catch {
        // Ignore non-configurable properties
      }
    }

    return wrapped;
  }

  function wrapObjectMethods<T extends object>(obj: T, name = "object"): T {
    if (typeof obj !== "object" || obj === null) {
      return obj;
    }

    const trackedMethods = new Map<string | symbol, unknown>();
    const proxyHandler: ProxyHandler<T> = {
      get(target, prop, receiver) {
        const value = Reflect.get(target, prop, receiver);

        if (typeof value === "function" && !trackedMethods.has(prop)) {
          const methodName = typeof prop === "string" ? prop : String(prop);
          const wrapped = wrapFunction(value, `${name}.${methodName}`);
          trackedMethods.set(prop, wrapped);
          return wrapped;
        }

        return value;
      },
    };

    return new Proxy(obj, proxyHandler);
  }

  function wrapClass<T extends new (...args: unknown[]) => unknown>(
    cls: T,
    name = cls.name || "AnonymousClass",
  ): T {
    if (typeof cls !== "function") {
      return cls;
    }

    const wrapped = function (this: unknown, ...args: unknown[]) {
      const startTime = performance.now();
      const callId = `${name}-constructor-${Date.now()}`;

      tracker.logEvent("function", {
        operation: "constructor_call",
        callId,
        name: `${name} (constructor)`,
        arguments: trackArguments
          ? safeSerialize(args.slice(0, maxArgs))
          : "[not tracked]",
      });

      // @ts-ignore
      const instance = new cls(...args);

      const duration = performance.now() - startTime;
      tracker.logEvent("function", {
        operation: "constructor_end",
        callId,
        name: `${name} (constructor)`,
        duration: Math.round(duration),
      });

      return wrapObjectMethods(instance, name);
    } as T;

    // Preserve static methods
    for (const key of Object.keys(cls)) {
      try {
        (wrapped as unknown as Record<string, unknown>)[key] = (
          cls as unknown as Record<string, unknown>
        )[key];
      } catch {
        // Ignore
      }
    }

    // Preserve prototype
    wrapped.prototype = cls.prototype;

    Object.defineProperty(wrapped, "name", {
      value: name,
      configurable: true,
    });

    return wrapped;
  }

  return {
    wrapFunction,
    wrapObjectMethods,
    wrapClass,
  };
}

export function trackFunction<T extends (...args: unknown[]) => unknown>(
  fn: T,
  tracker: Tracker,
  name?: string,
): T {
  const { wrapFunction } = createFunctionTracker(tracker);
  return wrapFunction(fn, name);
}

export function wrapClass<T extends new (...args: unknown[]) => unknown>(
  cls: T,
  tracker: Tracker,
  name?: string,
): T {
  const { wrapClass: internalWrap } = createFunctionTracker(tracker);
  return internalWrap(cls, name);
}

/**
 * Check if a function is native
 */
function isNativeFunction(fn: Function): boolean {
  if (!fn) return false;

  // Check for native function string
  const fnStr = fn.toString();
  return (
    (fnStr.startsWith("function ") && fnStr.includes("[native code]")) ||
    (fnStr.startsWith("class ") && fnStr.includes("[native code]")) ||
    /^[native code]/.test(fnStr) ||
    /^\[native code\]/.test(fnStr)
  );
}
