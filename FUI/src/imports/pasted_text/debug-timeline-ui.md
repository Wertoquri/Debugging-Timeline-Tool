You are a senior product designer working at Stripe / Vercel / Linear.

Your task is to design a modern, premium UI for a developer tool called:

👉 "Debug Timeline Tool"

--------------------------------------------------

🧠 PRODUCT IDEA

A debugging tool that allows developers to:

🎬 Replay their application like a video  
🔍 See all runtime events (API, state, errors)  
🧠 Understand the root cause of bugs  

The UI should feel like:
- Chrome DevTools (powerful)
- Linear (clean & minimal)
- Stripe Dashboard (premium)
- Vercel (modern & fast)

--------------------------------------------------

🎯 DESIGN GOALS

- Clean and minimal (no clutter)
- Premium dark UI (default)
- Smooth and modern
- Focus on data visualization
- Feels like a professional dev tool
- Highly interactive (hover, transitions)

--------------------------------------------------

🎨 STYLE GUIDE

Theme:
- Dark-first UI

Colors:
- Background: #0B0F14
- Panel: #11161C
- Border: rgba(255,255,255,0.06)
- Text Primary: #E6EDF3
- Text Secondary: #9DA7B3

Accent colors:
- API: blue (#3B82F6)
- Error: red (#EF4444)
- State: green (#10B981)
- Async: purple (#8B5CF6)
- Function: yellow (#F59E0B)

Effects:
- Soft shadows
- Subtle glow on active elements
- Glassmorphism panels (light blur)
- Smooth transitions (200–300ms)

Typography:
- Font: Inter / SF Pro
- Large headings: bold
- Monospace for code: JetBrains Mono

--------------------------------------------------

📐 LAYOUT STRUCTURE

Create a full-screen devtool layout:

--------------------------------------------------

TOP BAR (Sticky)

Contains:
- Logo (🎬 icon)
- Project name: "Debug Timeline"
- Status indicator (● Recording / Paused)
- Buttons:
  - ⏺ Record
  - ▶ Play
  - ⏸ Pause
  - ⏹ Stop
  - 📊 Stats
  - 🌙 Theme toggle
  - 🗑 Clear

Style:
- Minimal, glassy, slightly blurred
- Subtle border bottom

--------------------------------------------------

MAIN LAYOUT (3 PANELS)

Split screen layout:

LEFT (60%) → Timeline + Playback  
RIGHT TOP (20%) → Event List  
RIGHT BOTTOM (20%) → Event Details  

--------------------------------------------------

🎬 TIMELINE PANEL (MAIN FOCUS)

Design like a VIDEO EDITOR timeline:

Features:
- Horizontal timeline with time markers
- Event dots/icons with color coding
- Zoom slider (0.5x – 8x)
- Playhead (vertical glowing line)
- Progress bar

Interactions:
- Hover → show tooltip preview
- Click → seek to event
- Drag → scrub timeline

Visual:
- Smooth gradients
- Animated playhead
- Subtle glow on active event

--------------------------------------------------

🎮 PLAYBACK CONTROLS

Below timeline:

- ⏮ Step back
- ⏹ Stop
- ▶ Play
- ⏭ Step forward
- Speed dropdown (0.5x / 1x / 2x / 4x)

Style:
- Rounded buttons
- Hover glow
- Minimal icons

--------------------------------------------------

📜 EVENT LIST PANEL

Right side (top):

Features:
- Virtualized list
- Filter dropdown (All / API / Error / State / Async)
- Search input
- Event counter

Each item:
- Index
- Icon (colored)
- Short description
- Timestamp
- Error indicator (if any)

Style:
- Compact rows
- Hover highlight
- Active row = glowing border

--------------------------------------------------

🔍 EVENT DETAILS PANEL

Right side (bottom):

Tabs:

1. 📦 Payload (JSON viewer)
2. 🔄 Diff (state changes)
3. 🔗 Context (previous events)
4. 🧠 Analysis (ROOT CAUSE)

--------------------------------------------------

🧠 ROOT CAUSE PANEL (IMPORTANT)

For error events:

Design a highlighted section:

- Red header: ❌ Error detected
- Section:
  - 💡 Likely cause
  - 🔗 Event chain
  - 📜 Context before error

Example:

"API request failed → state became null → UI crashed"

Style:
- Slight red glow
- Card-like design
- Clear hierarchy

--------------------------------------------------

🔗 EVENT RELATION VIEW (ADVANCED)

Optional panel or modal:

- Graph view of events
- Nodes connected (click → fetch → state → error)

Style:
- Minimal graph
- Smooth lines
- Hover highlights connections

--------------------------------------------------

📊 STATS PANEL (MODAL)

- Total events
- Events per type
- Events/sec
- Uptime

Use:
- small charts
- bars / progress indicators

--------------------------------------------------

✨ MICRO-INTERACTIONS

Add:

- Hover animations on events
- Smooth timeline scrubbing
- Animated counters
- Glow on active elements
- Fade transitions between tabs

--------------------------------------------------

📱 RESPONSIVE

- Desktop-first
- Tablet: stack panels
- Mobile: simplified (timeline + list)

--------------------------------------------------

🎯 FINAL RESULT

The UI should feel like:

👉 A premium developer tool  
👉 Something used inside Chrome DevTools  
👉 Clean, fast, and powerful  
👉 "I want to use this every day"

--------------------------------------------------

IMPORTANT:

- Avoid clutter
- Prioritize readability
- Use spacing and hierarchy
- Make interactions feel smooth and natural
