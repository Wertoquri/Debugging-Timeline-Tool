import { Tracker } from "../tracker";
import { safeSerialize } from "../utils/serialize";

type StatePath = string[];

interface StateTrackerOptions {
  maxDepth?: number;
  trackArrays?: boolean;
  skipSymbols?: boolean;
  onChange?: (path: string[], oldValue: unknown, newValue: unknown) => void;
}

export function createStateTracker(
  tracker: Tracker,
  options: StateTrackerOptions = {},
): <T extends object>(state: T, name?: string) => T {
  const {
    maxDepth = 10,
    trackArrays = true,
    skipSymbols = true,
    onChange,
  } = options;

  const trackedStates = new WeakSet<object>();

  function createProxy<T extends object>(
    target: T,
    path: StatePath,
    depth: number,
  ): T {
    if (depth > maxDepth || trackedStates.has(target)) {
      return target;
    }

    trackedStates.add(target);

    return new Proxy(target, {
      get(target, prop, receiver) {
        const value = Reflect.get(target, prop, receiver);

        // Skip symbols if configured
        if (skipSymbols && typeof prop === "symbol") {
          return value;
        }

        // Track function calls on methods
        if (typeof value === "function") {
          const methodName = path.join(".") + "." + String(prop);
          return function (this: unknown, ...args: unknown[]) {
            tracker.logEvent(
              "function",
              {
                operation: "method_call",
                name: methodName,
                arguments: safeSerialize(args.slice(0, 5)),
              },
              {
                source: "stateTracker",
              },
            );
            return value.apply(this, args);
          };
        }

        // Recursively proxy nested objects
        if (value !== null && typeof value === "object") {
          const newPath = [...path, String(prop)];
          return createProxy(value, newPath, depth + 1);
        }

        return value;
      },

      set(target, prop, value, receiver) {
        if (skipSymbols && typeof prop === "symbol") {
          return Reflect.set(target, prop, value, receiver);
        }

        const oldValue = Reflect.get(target, prop, receiver);

        // Skip if value hasn't changed
        if (oldValue === value) {
          return true;
        }

        const currentPath = [...path, String(prop)];

        tracker.logEvent(
          "state",
          {
            operation: "mutation",
            path: currentPath.join("."),
            property: String(prop),
            oldValue: safeSerialize(oldValue),
            newValue: safeSerialize(value),
          },
          {
            source: "stateTracker",
          },
        );

        onChange?.(currentPath, oldValue, value);

        return Reflect.set(target, prop, value, receiver);
      },

      deleteProperty(target, prop) {
        if (skipSymbols && typeof prop === "symbol") {
          return Reflect.deleteProperty(target, prop);
        }

        const oldValue = Reflect.get(target, prop);

        tracker.logEvent(
          "state",
          {
            operation: "delete",
            path: [...path, String(prop)].join("."),
            property: String(prop),
            oldValue: safeSerialize(oldValue),
          },
          {
            source: "stateTracker",
          },
        );

        return Reflect.deleteProperty(target, prop);
      },

      has(target, prop) {
        return Reflect.has(target, prop);
      },

      ownKeys(target) {
        return Reflect.ownKeys(target);
      },
    });
  }

  return function trackState<T extends object>(
    state: T,
    name = "anonymous",
  ): T {
    tracker.logEvent(
      "state",
      {
        operation: "init",
        name,
        initialState: safeSerialize(state),
      },
      {
        source: "stateTracker",
      },
    );

    return createProxy(state, [name], 0);
  };
}

export function trackObject<T extends object>(
  obj: T,
  tracker: Tracker,
  name = "object",
): T {
  const trackState = createStateTracker(tracker);
  return trackState(obj, name);
}

/**
 * Optimized state tracker for React-like state
 */
export function createReactStyleStateTracker<T extends Record<string, unknown>>(
  tracker: Tracker,
  initialState: T,
  name = "state",
): {
  state: T;
  setState: (updates: Partial<T>) => void;
} {
  let currentState = { ...initialState };
  const stateProxy = createStateTracker(tracker)(currentState, name);

  return {
    get state() {
      return currentState;
    },
    setState(updates: Partial<T>) {
      const oldState = currentState;
      currentState = { ...currentState, ...updates };

      tracker.logEvent(
        "state",
        {
          operation: "setState",
          name,
          oldState: safeSerialize(oldState),
          newState: safeSerialize(currentState),
          changedKeys: Object.keys(updates),
        },
        {
          source: "stateTracker",
        },
      );
    },
  };
}
