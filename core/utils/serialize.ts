const MAX_DEPTH = 5;
const MAX_ARRAY_LENGTH = 100;
const MAX_OBJ_PROPS = 50;
const MAX_STRING_LENGTH = 1000;
const MAX_JSON_LENGTH = 50000;

const seenObjects = new WeakSet();

/**
 * Safe serialization with multiple safeguards to prevent memory issues
 */
export function safeSerialize(value: unknown, depth = 0): unknown {
  // Depth check
  if (depth > MAX_DEPTH) {
    return '[Max Depth Exceeded]';
  }

  // Primitive types - fast path
  if (value === null || value === undefined) {
    return value;
  }

  const type = typeof value;

  if (type === 'number') {
    return isFinite(value) ? value : `[${value}]`;
  }

  if (type === 'boolean') {
    return value;
  }

  if (type === 'string') {
    return value.length > MAX_STRING_LENGTH
      ? value.substr(0, MAX_STRING_LENGTH) + '...[truncated]'
      : value;
  }

  if (type === 'function') {
    return `[Function: ${value.name || 'anonymous'}]`;
  }

  if (type === 'symbol') {
    return value.toString();
  }

  if (type === 'bigint') {
    return `[BigInt: ${value.toString()}]`;
  }

  // Circular reference check for objects
  if (type === 'object' && value !== null) {
    if (seenObjects.has(value as object)) {
      return '[Circular Reference]';
    }
    seenObjects.add(value as object);
  }

  // Special types
  if (value instanceof Promise) {
    return '[Promise]';
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value instanceof RegExp) {
    return value.toString();
  }

  if (value instanceof Error) {
    return {
      __type: 'Error',
      name: value.name,
      message: value.message,
      stack: value.stack?.substr(0, MAX_STRING_LENGTH),
    };
  }

  if (value instanceof Map) {
    const entries: Array<[string, unknown]> = [];
    let count = 0;
    for (const [k, v] of value.entries()) {
      if (count >= MAX_OBJ_PROPS) break;
      entries.push([String(k), safeSerialize(v, depth + 1)]);
      count++;
    }
    return { __type: 'Map', entries };
  }

  if (value instanceof Set) {
    const items: unknown[] = [];
    let count = 0;
    for (const item of value) {
      if (count >= MAX_OBJ_PROPS) break;
      items.push(safeSerialize(item, depth + 1));
      count++;
    }
    return { __type: 'Set', items };
  }

  // Arrays
  if (Array.isArray(value)) {
    if (value.length > MAX_ARRAY_LENGTH) {
      return value
        .slice(0, MAX_ARRAY_LENGTH)
        .map((v) => safeSerialize(v, depth + 1))
        .concat([`...${value.length - MAX_ARRAY_LENGTH} more items`]);
    }
    return value.map((v) => safeSerialize(v, depth + 1));
  }

  // Objects
  if (type === 'object') {
    try {
      const result: Record<string, unknown> = {};
      let count = 0;

      // Get own enumerable properties
      for (const key of Object.keys(value)) {
        if (count >= MAX_OBJ_PROPS) {
          result['[More...]'] = '[Truncated]';
          break;
        }

        // Skip internal/symbol properties
        if (key.startsWith('__') || key.startsWith('@@')) {
          continue;
        }

        const val = (value as Record<string, unknown>)[key];
        result[key] = safeSerialize(val, depth + 1);
        count++;
      }

      return result;
    } catch {
      return '[Serialization Error]';
    } finally {
      seenObjects.delete(value as object);
    }
  }

  return value;
}

/**
 * Serialize to JSON string with length limit
 */
export function serializeToJSON(value: unknown): string {
  try {
    const serialized = safeSerialize(value);
    const json = JSON.stringify(serialized);

    if (!json) return 'null';

    return json.length > MAX_JSON_LENGTH
      ? json.substr(0, MAX_JSON_LENGTH) + '...[truncated]'
      : json;
  } catch {
    return '[Serialization Error]';
  }
}

/**
 * Quick type check for serializable values
 */
export function isSerializable(value: unknown): boolean {
  const type = typeof value;
  return (
    type === 'string' ||
    type === 'number' ||
    type === 'boolean' ||
    value === null ||
    value === undefined ||
    Array.isArray(value) ||
    (type === 'object' && value !== null)
  );
}
