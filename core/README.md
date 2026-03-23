# Auto-Tracking System

Automatic runtime tracking for the Debugging Timeline Tool.

## Usage

### Basic (Zero-Config)

```typescript
import autoTracker from 'debug-timeline-tool/core';

// Enable all tracking
autoTracker.enable();

// Your app code...
fetch('/api/data'); // Automatically tracked!
```

### With Configuration

```typescript
import { AutoTracker } from 'debug-timeline-tool/core';

const tracker = new AutoTracker({
  trackFetch: true,
  trackErrors: true,
  trackAsync: true,
  trackState: false,    // Optional: Proxy-based state tracking
  trackFunctions: false, // Optional: Requires Babel plugin
});

tracker.enable();
```

### State Tracking (Proxy-based)

```typescript
import autoTracker from 'debug-timeline-tool/core';

const state = autoTracker.createStateTracker({ count: 0 }, 'appState');

state.count = 1; // Automatically logged!
```

### Function Tracking

```typescript
import autoTracker from 'debug-timeline-tool/core';

const myFunction = autoTracker.trackFunction(
  (a: number, b: number) => a + b,
  'addFunction'
);

myFunction(1, 2); // Automatically logged!
```

## Babel Plugin

Automatically instrument all functions at build time.

### Setup

```javascript
// babel.config.js
module.exports = {
  plugins: [
    ['debug-timeline-tool/instrumentation/babel-plugin', {
      exclude: ['node_modules'],
      trackArguments: true,
      trackReturnValue: true,
    }]
  ]
};
```

### What Gets Tracked

- Function declarations
- Arrow functions assigned to variables
- Object methods
- Class methods

## Tracked Events

| Type | Description |
|------|-------------|
| `api` | Fetch requests (URL, method, status, duration) |
| `error` | Global errors, unhandled rejections |
| `async` | setTimeout, setInterval, Promises |
| `state` | Object mutations (via Proxy) |
| `function` | Function calls (via Babel plugin) |

## API

```typescript
// Enable/disable
autoTracker.enable();
autoTracker.disable();
autoTracker.isEnabled();

// Subscribe to events
const unsubscribe = autoTracker.subscribe(event => {
  console.log(event.type, event.payload);
});

// Get events
const events = autoTracker.getEvents();
const json = autoTracker.export();

// Manual tracking
autoTracker.trackFunction(fn, 'name');
autoTracker.trackObject(obj, 'name');
```

## Performance

- Monkey-patching has minimal overhead
- Proxy-based state tracking adds ~5-10% per mutation
- Babel plugin adds ~2-5ms per function call
- Events are serialized with depth limits to prevent slowdowns

## Browser Support

- Modern browsers (ES2020+)
- Requires: Proxy, Promise, fetch
