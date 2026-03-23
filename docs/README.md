# Debugging Timeline Tool - Documentation

## 🚀 Quick Start

```bash
npm install
npm run dev
```

The app opens with a split view:
- **Left**: Demo application
- **Right**: Timeline debugger

Click **⏺ Record** and interact with the demo to see events captured in real-time.

---

## 📖 Table of Contents

1. [Overview](#overview)
2. [Installation](#installation)
3. [API Reference](#api-reference)
4. [Auto-Tracking Features](#auto-tracking-features)
5. [UI Guide](#ui-guide)
6. [Performance](#performance)
7. [Examples](#examples)

---

## Overview

The Debugging Timeline Tool is a developer utility that records runtime events and allows replaying them like a video timeline.

### Key Features

| Feature | Description |
|---------|-------------|
| **Auto-Tracking** | Zero-config recording of fetch, errors, async ops |
| **State Tracking** | Proxy-based mutation tracking |
| **Function Tracking** | Optional Babel plugin for auto-wrapping |
| **Timeline Playback** | Play, pause, seek through events |
| **Filtering** | Filter by type, search by payload |
| **Export/Import** | Save timelines as JSON |
| **Dark/Light Mode** | Theme toggle |
| **Statistics** | Event counts, rates, uptime |

---

## Installation

### Basic Setup

```typescript
import autoTracker from 'debug-timeline-tool/core';

// Enable auto-tracking
autoTracker.enable();
```

### With Configuration

```typescript
import { AutoTracker } from 'debug-timeline-tool/core';

const tracker = new AutoTracker({
  trackFetch: true,        // Track fetch requests
  trackErrors: true,       // Track global errors
  trackAsync: true,        // Track setTimeout, Promises
  trackState: false,       // Proxy-based state (opt-in)
  trackFunctions: false,   // Function wrapping (opt-in)
  maxEvents: 10000,        // Max events in memory
  throttleMs: 16,          // Throttle notifications (~60fps)
  enableRateLimiting: true, // Prevent event flooding
});

tracker.enable();
```

---

## API Reference

### AutoTracker Class

#### Methods

```typescript
// Enable/disable tracking
autoTracker.enable(): void
autoTracker.disable(): void
autoTracker.isEnabled(): boolean

// Get tracker instance
autoTracker.getTracker(): Tracker

// State tracking
autoTracker.createStateTracker<T>(state: T, name?: string): T
autoTracker.trackObject<T>(obj: T, name?: string): T
autoTracker.createReactState<T>(initial: T, name?: string): { state: T, setState: (u: Partial<T>) => void }

// Function tracking
autoTracker.trackFunction<T extends (...args: unknown[]) => unknown>(fn: T, name?: string): T
autoTracker.wrapObject<T extends object>(obj: T, name?: string): T
autoTracker.wrapClass<T extends new (...args: unknown[]) => unknown>(cls: T, name?: string): T

// Subscription
autoTracker.subscribe((event: RuntimeEvent) => void): () => void

// Event access
autoTracker.getEvents(): RuntimeEvent[]
autoTracker.getEventAt(index: number): RuntimeEvent | null
autoTracker.getEventsByType(type: EventType): RuntimeEvent[]
autoTracker.getEventCount(): number
autoTracker.getStats(): { totalEvents, eventsPerType, uptime, eventsPerSecond }

// Export/Import/Clear
autoTracker.export(): string
autoTracker.import(json: string): void
autoTracker.clear(): void
```

### RuntimeEvent Interface

```typescript
interface RuntimeEvent {
  id: string;              // Unique identifier
  timestamp: number;       // Unix timestamp (ms)
  type: EventType;         // 'state' | 'function' | 'api' | 'error' | 'async'
  payload: Record<string, unknown>;  // Event data
  metadata?: {
    source?: string;       // Event source
    duration?: number;     // Duration in ms
    severity?: 'info' | 'warning' | 'error';
  };
}
```

---

## Auto-Tracking Features

### 1. Fetch Tracking (Enabled by Default)

All fetch requests are automatically intercepted:

```typescript
// This is automatically tracked!
const response = await fetch('/api/users');
```

**Tracked Data:**
- URL, method, status
- Duration (using `performance.now()`)
- Content-Type, Content-Length headers
- Success/failure status

### 2. Error Tracking (Enabled by Default)

Captures:
- Global errors (`window.onerror`)
- Unhandled promise rejections
- Console errors (`console.error`)

```typescript
// Automatically captured
throw new Error('Oops!');

// Also captured
console.error('Error:', error);
```

### 3. Async Operations (Enabled by Default)

Tracks:
- `setTimeout` / `setInterval`
- `clearTimeout` / `clearInterval`
- Promise creation, resolution, rejection
- MutationObserver callbacks

```typescript
// All tracked automatically
setTimeout(() => {}, 1000);
new Promise(resolve => setTimeout(resolve, 500));
```

### 4. State Tracking (Opt-In)

Proxy-based mutation tracking:

```typescript
const state = autoTracker.createStateTracker(
  { count: 0, user: null },
  'appState'
);

state.count = 1;        // ✅ Tracked
state.user = { id: 1 }; // ✅ Tracked
```

**Features:**
- Nested object tracking
- Array mutation tracking
- Delete property tracking
- Method call tracking on state objects

### 5. Function Tracking (Opt-In)

Manual wrapping:

```typescript
const trackedFn = autoTracker.trackFunction(
  (a: number, b: number) => a + b,
  'addFunction'
);

trackedFn(2, 3); // ✅ Tracked
```

Wrap objects:

```typescript
const api = autoTracker.wrapObject({
  fetch: () => fetch('/api'),
  save: (data) => save(data),
}, 'api');
```

---

## UI Guide

### Timeline View

```
┌─────────────────────────────────────────────────┐
│  🎬 Debugging Timeline    [● Recording]        │
│  [⏺ Record] [📥 Export] [🌙] [🗑 Clear]        │
├─────────────────────────────────────────────────┤
│  Timeline: 🟡──🔵──❌──🟢──🟡                   │
│  Progress: ████████░░░░░░░░░░░                  │
│  14:30:25                          14:30:45    │
│  📊 150 events  ❌ 5 errors  ▶ Event 45         │
├─────────────────────────────────────────────────┤
│  [⏮] [⏹] [⏸] [⏭]  ━━━━━━━━━━ 45/150  [1x ▼]   │
├───────────────────┬─────────────────────────────┤
│ Events [150]      │ Event Details               │
│ ───────────────── │ ─────────────────────────── │
│ [🔄] state        │ 📋 Basic Info               │
│ count: 0 → 1      │ Type: state                 │
│ 14:30:25          │ Time: 2024-01-15 14:30:25   │
│                   │                             │
│ [🌐] api          │ 📦 Payload                  │
│ GET /api/users    │ { operation: "fetch",       │
│ 200 • 45ms        │   url: "/api/users",        │
│                   │   status: 200 }             │
└───────────────────┴─────────────────────────────┘
```

### Controls

| Control | Action |
|---------|--------|
| **⏺ Record** | Start/stop recording |
| **⏮** | Jump to start |
| **⏹** | Stop playback |
| **⏸/▶** | Pause/Play |
| **⏭** | Jump to end |
| **Slider** | Seek to position |
| **Speed** | 0.25x - 4x playback |
| **📥 Export** | Download JSON |
| **📤 Import** | Load JSON file |
| **📊 Stats** | View statistics |
| **🌙/☀️** | Toggle theme |
| **🗑 Clear** | Clear all events |

### Filters

- **All Types**: Show all events
- **State**: State mutations only
- **Function**: Function calls only
- **API**: Fetch requests only
- **Error**: Errors only
- **Async**: Async operations only

### Search

Search by:
- Event ID
- Payload content (JSON)
- URL, function name, error message

---

## Performance

### Optimizations

| Feature | Impact |
|---------|--------|
| Circular Buffer | Fixed memory (default 10K events) |
| Throttling | ~60fps event notifications |
| Rate Limiting | Max 100 events/sec per type |
| Safe Serialization | Max depth 5, 100 array items |
| WeakSet Tracking | No memory leaks from Proxies |

### Benchmarks

| Operation | Overhead |
|-----------|----------|
| Fetch tracking | <1ms |
| Error tracking | ~0.1ms |
| State mutation | ~0.5ms |
| Function wrap | ~0.2ms |
| Promise tracking | ~0.3ms |

### Memory Usage

- Base: ~500KB
- Per 1000 events: ~100KB
- Max (10K events): ~1.5MB

---

## Examples

### React Integration

```typescript
import autoTracker from 'debug-timeline-tool/core';

// Enable on app start
autoTracker.enable();

function App() {
  // Track state
  const [count, setCount] = useState(0);
  const trackedState = autoTracker.createStateTracker({ count }, 'reactState');
  
  useEffect(() => {
    trackedState.count = count; // Auto-tracked
  }, [count]);
  
  return <button onClick={() => setCount(c => c + 1)}>{count}</button>;
}
```

### API Client Tracking

```typescript
class ApiClient {
  constructor() {
    autoTracker.wrapObject(this, 'ApiClient');
  }
  
  async fetch(url: string) {
    // Auto-tracked via fetch patch
    return fetch(url);
  }
  
  async save(data: unknown) {
    // Auto-tracked via wrapObject
    return fetch('/api/save', { 
      method: 'POST', 
      body: JSON.stringify(data) 
    });
  }
}

const api = new ApiClient();
```

### Error Boundary

```typescript
class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error) {
    // Manually log to timeline
    autoTracker.getTracker().logEvent('error', {
      source: 'ErrorBoundary',
      error: error.message,
      stack: error.stack,
    }, { severity: 'error' });
  }
  
  render() {
    return this.props.children;
  }
}
```

### Custom Event Tracking

```typescript
const tracker = autoTracker.getTracker();

// Log custom events
tracker.logEvent('function', {
  operation: 'user_action',
  action: 'click',
  element: '#submit-button',
}, {
  source: 'custom',
  severity: 'info',
});
```

---

## Browser Support

| Browser | Version |
|---------|---------|
| Chrome | 80+ |
| Firefox | 75+ |
| Safari | 13+ |
| Edge | 80+ |

**Required APIs:**
- `Proxy`
- `Promise`
- `fetch`
- `performance.now()`

---

## Troubleshooting

### Events not showing

1. Check if recording is enabled (status badge)
2. Verify `autoTracker.enable()` was called
3. Check browser console for errors

### High memory usage

1. Reduce `maxEvents` in config
2. Enable rate limiting
3. Clear events periodically

### Missing function calls

1. Enable `trackFunctions: true`
2. Use `autoTracker.trackFunction()` manually
3. Consider Babel plugin for auto-wrapping

### State not tracked

1. Use `createStateTracker()` for Proxy
2. Direct mutations only (no `setState` patterns)
3. Check max depth limit (5 levels)

---

## License

MIT
