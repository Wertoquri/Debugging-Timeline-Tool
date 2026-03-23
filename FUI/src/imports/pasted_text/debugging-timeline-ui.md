Design a modern, professional UI for a developer tool called:

"Debugging Timeline Tool"

This is a web-based developer tool similar to Chrome DevTools, Linear, and Stripe dashboards.

========================================
🎯 GOAL
========================================
Create a clean, modern, dark-themed interface that helps developers debug code by visualizing runtime events as a timeline.

The UI must feel:
- professional
- minimal
- fast
- developer-focused
- not cluttered

========================================
🎨 DESIGN STYLE
========================================

- Dark-first UI (primary mode)
- Inspired by:
  - Linear (clean, minimal)
  - Stripe Dashboard (spacing, typography)
  - Chrome DevTools (functionality)
- Use subtle gradients, soft shadows
- Rounded corners (8px–12px)
- Smooth hover states
- No bright or saturated colors

Typography:
- Modern sans-serif (Inter / SF Pro)
- Clear hierarchy:
  - Title
  - Section labels
  - Code / JSON text

========================================
📐 LAYOUT STRUCTURE
========================================

Split layout (horizontal):

LEFT SIDE (60% width):
- Demo App / User Application

RIGHT SIDE (40% width):
- Debugging Timeline Tool UI

Inside Debug Tool:

----------------------------------------
1. TOP BAR
----------------------------------------
- App title: "Timeline Debugger"
- Recording status indicator:
  - ● Recording (red)
  - ○ Idle (gray)
- Buttons:
  - ⏺ Record
  - ⏹ Stop
  - 🧠 Analyze
  - 🌓 Toggle theme
  - 🗑 Clear

Minimal, aligned horizontally

----------------------------------------
2. TIMELINE (MAIN FEATURE)
----------------------------------------
This is the most important component.

- Horizontal timeline bar
- Zoom controls:
  - slider or +/- buttons
- Markers for events:
  - ❌ errors (red)
  - 🌐 API (blue)
  - 🔄 state (yellow)
  - ⚡ functions (purple)

- Playhead (vertical line)
- Progress bar
- Hover tooltip:
  - event type
  - timestamp
  - short description

- Click marker → jump to event

Style:
- clean, minimal
- soft glow for active marker
- smooth animations

----------------------------------------
3. PLAYBACK CONTROLS
----------------------------------------
Centered controls:

- ⏮ Previous
- ⏹ Stop
- ▶ Play
- ⏭ Next
- Speed dropdown:
  - 0.5x, 1x, 2x, 5x

Slider showing current position

----------------------------------------
4. EVENT LIST (SCROLLABLE)
----------------------------------------
- Vertical list of events
- Each item:
  - icon (type)
  - short label
  - timestamp
- Highlight selected event
- Hover effect

Grouped by:
- time or type (optional)

Search bar at top:
- "Search events..."

Filter dropdown:
- All / Errors / API / State / Functions

----------------------------------------
5. EVENT DETAILS PANEL
----------------------------------------
Right panel (or bottom split)

Tabs:

1. Payload
- JSON viewer
- syntax highlighting

2. Diff
- side-by-side comparison:
  - old vs new state

3. Context
- last 10 events before this

4. Analysis (IMPORTANT)
- Root cause explanation
- Example:
  ❌ API failed (500)
  → state updated incorrectly
  → error triggered

- Show chain visually:
  API → State → Error

Buttons:
- Copy JSON
- Download event

----------------------------------------
🎯 UX DETAILS (IMPORTANT)
----------------------------------------

- Smooth transitions between states
- No lag when scrolling
- Minimal clicks to access info
- Always visible playback state
- Highlight errors strongly

----------------------------------------
🎨 COLOR SYSTEM
----------------------------------------

Background:
- #0F1115 (main)
- #1A1D23 (panels)

Text:
- Primary: #FFFFFF
- Secondary: #A0A4AB

Accent colors:
- Error: #FF5D5D
- API: #4DA3FF
- State: #FFD166
- Function: #B388FF

----------------------------------------
💡 EXTRA TOUCHES
----------------------------------------

- Subtle animations for playback
- Glow effect for active timeline marker
- Keyboard hints (small UI hints)
- Empty state (no events yet)

----------------------------------------
📱 RESPONSIVE
----------------------------------------

- Desktop-first
- Tablet support
- Collapse panels on smaller screens

========================================

Generate a full UI design including:
- layout
- components
- spacing
- typography
- color system
- interactions

Focus on clarity, usability, and developer experience.