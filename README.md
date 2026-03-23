# Debugging Timeline Tool

> **Debug your app like a video 🎬**

[![Version](https://img.shields.io/badge/version-2.0.0-blue)](https://github.com/yourusername/debug-timeline-tool)
[![License](https://img.shields.io/badge/license-MIT-green)](https://github.com/yourusername/debug-timeline-tool/blob/main/LICENSE)
[![Stars](https://img.shields.io/github/stars/yourusername/debug-timeline-tool?style=social)](https://github.com/yourusername/debug-timeline-tool)

**Visual timeline debugging for modern web apps.** Automatically record all runtime events and replay them to find bugs instantly.

![Demo](./docs/demo.gif)

---

## ✨ Why This Exists

> What if you could **rewind your application** to see exactly what happened before a bug?

Traditional debugging is like fixing a car with the engine running - you can see the problem, but not what caused it. **Debugging Timeline Tool** changes that by:

- 📹 **Recording everything** - API calls, errors, state changes, async operations
- 🎬 **Replaying like video** - Play, pause, seek through your app's history  
- 🧠 **Finding root causes** - AI-powered analysis identifies what went wrong
- 🔗 **Showing connections** - Visualize cause → effect relationships

Think **Chrome DevTools Timeline × Redux DevTools × Sentry Replay** - but simpler, faster, and free.

---

## 🚀 Quick Start

### Installation

```bash
npm install debug-timeline-tool
# or
yarn add debug-timeline-tool
```

### Usage

```typescript
import autoTracker from 'debug-timeline-tool';

// Enable auto-tracking (that's it!)
autoTracker.enable();

// Now automatically tracks:
await fetch('/api/data');     // ✅ API calls
throw new Error('Oops');      // ✅ Errors
setTimeout(fn, 1000);         // ✅ Async ops
state.count++;                // ✅ State changes
```

### Open the Debugger

```bash
npm run dev
```

Navigate to `http://localhost:5173` to see the timeline debugger in action.

---

## 🎯 Features

### 🎬 Session Replay

Play, pause, and seek through your application's timeline like watching a video.

- ⏯ **Play/Pause** - Watch events unfold in real-time
- ⏩ **Speed Control** - 0.5x, 1x, 1.5x, 2x playback
- 🎯 **Seek** - Jump to any point in time
- 📊 **Zoom** - 0.5x to 8x timeline zoom

### 🧠 AI-Powered Analysis

Automatic root cause detection when errors occur.

```
Error: Cannot read property 'name' of undefined

💡 Likely Root Cause:
❌ API GET /users returned 500
🔄 state.user became null
⚡ Component accessed user.name

🔗 Event Chain:
fetch → state change → error
```

### 🔗 Event Correlation

See how events are connected through cause and effect.

- **API → State → Error** - Track cascading failures
- **Temporal Grouping** - Events clustered by time
- **Pattern Detection** - Rapid changes, error cascades

### ⚡ Zero Config

Just import and enable. Automatic tracking of:

| Type | Icon | What's Tracked |
|------|------|----------------|
| **API** | 🌐 | All fetch requests with status, duration |
| **Errors** | ❌ | Global errors, unhandled rejections |
| **Async** | ⏱ | setTimeout, setInterval, Promises |
| **State** | 🔄 | Proxy-based state mutations |
| **Functions** | ⚡ | Manual or Babel-auto wrapped |

### 🌐 Shareable Sessions

Export debug sessions and share with your team.

```typescript
// Export
const json = tracker.export();
download(json, 'bug-session.json');

// Import
tracker.import(json);
```

### 🎨 Modern UI

Beautiful interface inspired by Stripe, Vercel, and Linear.

- 🌓 **Dark/Light Themes** - Smooth switching
- ✨ **Glassmorphism** - Modern blur effects
- 🎭 **Smooth Animations** - 60fps transitions
- 📱 **Responsive** - Works on all screen sizes

---

## 📖 Documentation

- **[Full Documentation](docs/FULL_DOCUMENTATION.md)** - Complete API reference, examples, and guides
- **[Landing Page](landing/index.html)** - Visual overview and features
- **[Implementation Roadmap](IMPLEMENTATION_ROADMAP.md)** - Future plans

---

## 🎯 Real-World Examples

### Debugging a Failed API Call

```typescript
import autoTracker from 'debug-timeline-tool';

autoTracker.enable();

// User clicks button
button.addEventListener('click', async () => {
  // This fails and you don't know why
  const user = await fetch('/api/users/123');
  
  // Error appears in timeline with context:
  // 1. API call → 500 error
  // 2. Previous state change
  // 3. Root cause identified
});
```

### Tracking State Changes

```typescript
// Create tracked state
const state = autoTracker.createStateTracker(
  { count: 0, user: null },
  'appState'
);

// All mutations automatically recorded
state.count = 1;
state.user = { name: 'John' };

// View changes in timeline with before/after diff
```

### Finding Race Conditions

```typescript
// Timeline shows:
// 1. fetch('/api/data') started
// 2. fetch('/api/data') started (second call)
// 3. fetch('/api/data') resolved (second)
// 4. fetch('/api/data') resolved (first) ← Oops!
// 5. State updated with stale data
// 6. Error thrown
```

---

## 🏗 Architecture

```
┌─────────────────────────────────────────┐
│           UI (React + TypeScript)       │
│  Timeline │ EventList │ Details │ Stats │
└─────────────────────────────────────────┘
                    │
┌───────────────────▼───────────────────┐
│         AutoTracker (Core API)        │
│  enable() │ disable() │ getTracker()  │
└───────────────────┬───────────────────┘
                    │
┌───────────────────▼───────────────────┐
│         Patching Layer                │
│  Fetch │ Errors │ Async │ State │ Fn  │
└───────────────────┬───────────────────┘
                    │
┌───────────────────▼───────────────────┐
│         Tracker (Event Store)         │
│  CircularBuffer │ Subscribe │ Export  │
└───────────────────────────────────────┘
```

---

## ⚡ Performance

Built for production with:

| Feature | Benefit |
|---------|---------|
| **Circular Buffer** | Fixed 10K events, auto-cleanup |
| **Throttling** | 60fps event notifications |
| **Rate Limiting** | Max 100 events/sec per type |
| **Virtual Scrolling** | Smooth 10,000+ events |
| **Safe Serialization** | Max depth 5, circular ref detection |

**Benchmarks:**

- Fetch tracking overhead: **<1ms**
- Memory per 1000 events: **~100KB**
- Max memory (10K events): **~1.5MB**

---

## 🛠 Tech Stack

- **Frontend:** React 18, TypeScript, Vite
- **Styling:** Custom CSS with CSS Variables
- **State:** Native React hooks
- **Virtualization:** react-window
- **Fonts:** Inter (Google Fonts)

---

## 🤝 Contributing

Contributions welcome! See:

1. **[IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md)** - Planned features
2. **[docs/FULL_DOCUMENTATION.md](docs/FULL_DOCUMENTATION.md)** - Development guide

### Quick Start for Contributors

```bash
# Clone
git clone https://github.com/yourusername/debug-timeline-tool.git

# Install
cd debug-timeline-tool
npm install

# Run dev
npm run dev

# Build
npm run build
```

---

## 📣 Share & Support

If you find this useful:

- ⭐ **Star this repo** - Helps others discover it
- 🐦 **Share on Twitter** - [@yourusername](https://twitter.com/yourusername)
- 💬 **Join Discord** - [Link](https://discord.gg/yourserver)
- ☕ **Buy me a coffee** - [Link](https://buymeacoffee.com/yourusername)

---

## 📄 License

MIT License - feel free to use in personal and commercial projects.

---

## 🙏 Acknowledgments

Inspired by:
- Chrome DevTools Timeline
- Redux DevTools
- Sentry Replay
- LogRocket

Built with ❤️ for developers everywhere.

---

<p align="center">
  <strong>Debug smarter, not harder.</strong>
</p>
