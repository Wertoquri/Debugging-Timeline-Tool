# Debugging Timeline Tool - Integration Examples

## Quick Start (Zero Config)

### Option 1: Simple Import

```typescript
// Just import and enable
import autoTracker from 'debug-timeline-tool/core';

autoTracker.enable();

// That's it! Everything is now tracked:
// - Fetch requests
// - Errors
// - Async operations
// - Console errors
```

### Option 2: One-Liner Init

```typescript
// In your entry file (index.tsx, main.ts, etc.)
import 'debug-timeline-tool/core/init';

// Auto-tracker is now enabled with sensible defaults
```

### Option 3: With Configuration

```typescript
import { AutoTracker } from 'debug-timeline-tool/core';

const tracker = new AutoTracker({
  trackFetch: true,        // Track API calls
  trackErrors: true,       // Track errors
  trackAsync: true,        // Track setTimeout, Promises
  trackState: true,        // Enable state tracking
  trackFunctions: true,    // Enable function wrapping
  maxEvents: 5000,         // Limit memory usage
  throttleMs: 32,          // Reduce update frequency
  enableRateLimiting: true, // Prevent flooding
});

tracker.enable();
```

---

## React Integration

### Basic React App

```tsx
// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import autoTracker from 'debug-timeline-tool/core';
import App from './App';

// Enable tracking
autoTracker.enable();

// Track React state with Proxy
const appState = autoTracker.createStateTracker({
  user: null,
  theme: 'dark',
  notifications: [],
}, 'reactState');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App appState={appState} />
  </React.StrictMode>
);
```

### Tracking React Hooks

```tsx
// src/hooks/useTrackedState.ts
import { useState, useCallback } from 'react';
import autoTracker from 'debug-timeline-tool/core';

export function useTrackedState<T>(
  initialState: T, 
  name: string
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState(initialState);
  
  const trackedSetState = useCallback((newState: T) => {
    const tracker = autoTracker.getTracker();
    tracker.logEvent('state', {
      name,
      prevState: state,
      newState,
    }, {
      source: `useTrackedState(${name})`,
    });
    
    setState(newState);
  }, [state, name]);
  
  return [state, trackedSetState];
}

// Usage
function MyComponent() {
  const [count, setCount] = useTrackedState(0, 'count');
  
  return (
    <button onClick={() => setCount(c => c + 1)}>
      Count: {count}
    </button>
  );
}
```

### Tracking API Calls

```tsx
// src/services/api.ts
import autoTracker from 'debug-timeline-tool/core';

// Wrap your API client
class ApiService {
  constructor() {
    autoTracker.wrapObject(this, 'ApiService');
  }
  
  async fetchUsers() {
    // This is auto-tracked via fetch patch!
    const response = await fetch('/api/users');
    return response.json();
  }
  
  async createUser(data: unknown) {
    // Auto-tracked
    const response = await fetch('/api/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.json();
  }
}

export const api = new ApiService();
```

### Error Boundary

```tsx
// src/components/ErrorBoundary.tsx
import React, { Component, ErrorInfo } from 'react';
import autoTracker from 'debug-timeline-tool/core';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }
  
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const tracker = autoTracker.getTracker();
    
    // Log to timeline
    tracker.logEvent('error', {
      source: 'ErrorBoundary',
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    }, {
      severity: 'error',
    });
    
    console.error('ErrorBoundary caught:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <h1>Something went wrong.</h1>;
    }
    
    return this.props.children;
  }
}
```

---

## Vue Integration

```ts
// src/main.ts
import { createApp } from 'vue';
import autoTracker from 'debug-timeline-tool/core';
import App from './App.vue';

const app = createApp(App);

// Enable tracking
autoTracker.enable();

// Track Vue reactive state
const state = autoTracker.createStateTracker({
  count: 0,
  user: null,
}, 'vueState');

app.mount('#app');
```

---

## Node.js Integration

```ts
// server/index.ts
import { AutoTracker } from 'debug-timeline-tool/core';

const tracker = new AutoTracker({
  trackFetch: true,
  trackErrors: true,
  trackAsync: true,
});

tracker.enable();

// Track Express middleware
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    tracker.getTracker().logEvent('api', {
      operation: 'http_request',
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: Date.now() - start,
    });
  });
  
  next();
});
```

---

## Advanced Features

### Smart Filtering

```ts
const tracker = autoTracker.getTracker();

// Get only errors
const errors = tracker.getEventsByType('error');

// Get events in time range
const recentEvents = tracker.getEventsInRange(0, 100);

// Find error context
import { findErrorContext } from 'debug-timeline-tool/core/utils/eventAnalysis';

const errorIndex = events.findIndex(e => e.type === 'error');
const context = findErrorContext(events, errorIndex, 10);
// Returns 10 events before the error
```

### Custom Events

```ts
const tracker = autoTracker.getTracker();

// Log custom business logic events
tracker.logEvent('function', {
  operation: 'checkout_started',
  cartId: 'abc123',
  items: cart.items.length,
  total: cart.total,
}, {
  source: 'checkout',
  severity: 'info',
});

// Log performance metrics
tracker.logEvent('async', {
  operation: 'page_load',
  duration: performance.now(),
  domContentLoaded: performance.getEntriesByName('domContentLoadedEventEnd')[0]?.startTime,
}, {
  source: 'performance',
});
```

### Export/Import for Debugging

```ts
// Export timeline for sharing
const timelineJson = autoTracker.export();
localStorage.setItem('debug-timeline', timelineJson);

// Or download as file
const blob = new Blob([timelineJson], { type: 'application/json' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = `timeline-${Date.now()}.json`;
a.click();

// Import later for analysis
const savedJson = localStorage.getItem('debug-timeline');
if (savedJson) {
  autoTracker.import(savedJson);
}
```

---

## Performance Tips

### 1. Limit Events in Production

```ts
const tracker = new AutoTracker({
  maxEvents: 1000,  // Lower limit for production
  throttleMs: 100,  // Less frequent updates
  enableRateLimiting: true,
});
```

### 2. Conditional Tracking

```ts
// Only enable in development
if (process.env.NODE_ENV === 'development') {
  autoTracker.enable();
}

// Or enable via URL param
if (window.location.search.includes('debug=true')) {
  autoTracker.enable();
}
```

### 3. Exclude Sensitive Data

```ts
const state = autoTracker.createStateTracker(
  { 
    count: 0,
    password: 'secret', // Will be serialized safely
    token: 'abc123',    // Will be truncated
  },
  'sensitiveState'
);
```

---

## Troubleshooting

### Events not showing

```ts
// Check if tracker is enabled
console.log(autoTracker.isEnabled());

// Manually log a test event
autoTracker.getTracker().logEvent('function', {
  operation: 'test_event',
}, { source: 'manual' });
```

### Too many events

```ts
// Clear events
autoTracker.clear();

// Or reduce max events
const tracker = new AutoTracker({ maxEvents: 1000 });
```

### Performance issues

```ts
// Increase throttle
const tracker = new AutoTracker({ throttleMs: 100 });

// Disable some tracking
const tracker = new AutoTracker({
  trackAsync: false,
  trackFunctions: false,
});
```
