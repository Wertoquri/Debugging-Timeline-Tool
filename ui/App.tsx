import React, { useState, useEffect, useCallback, useRef } from "react";
import autoTracker, { Tracker, RuntimeEvent } from "../core";
import { PlaybackControls } from "./components/PlaybackControls";
import { EventList } from "./components/EventList";
import { EventDetails } from "./components/EventDetails";
import { Timeline } from "./components/Timeline";
import { Stats } from "./components/Stats";
import "./App.css";

export const App: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [events, setEvents] = useState<RuntimeEvent[]>([]);
  const [playbackState, setPlaybackState] = useState({
    isPlaying: false,
    currentIndex: 0,
    speed: 1,
  });
  const [selectedEvent, setSelectedEvent] = useState<RuntimeEvent | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showStats, setShowStats] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  const tracker: Tracker = autoTracker.getTracker();

  useEffect(() => {
    setEvents(tracker.getEvents());
    const unsubscribe = tracker.subscribe((event) => {
      setEvents((prev) => [...prev, event]);
    });
    return unsubscribe;
  }, [tracker]);

  const play = useCallback(() => {
    if (playbackState.isPlaying || events.length === 0) return;
    const interval = setInterval(() => {
      setPlaybackState((prev) => {
        if (prev.currentIndex >= events.length) {
          clearInterval(interval);
          return { ...prev, isPlaying: false };
        }
        return {
          ...prev,
          currentIndex: prev.currentIndex + 1,
          isPlaying: true,
        };
      });
    }, 500 / playbackState.speed);
    playbackTimerRef.current = interval;
    setPlaybackState((prev) => ({ ...prev, isPlaying: true }));
  }, [events.length, playbackState.speed]);

  const pause = useCallback(() => {
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    setPlaybackState((prev) => ({ ...prev, isPlaying: false }));
  }, []);

  const stop = useCallback(() => {
    pause();
    setPlaybackState((prev) => ({ ...prev, currentIndex: 0 }));
    setSelectedEvent(null);
  }, [pause]);

  const seek = useCallback(
    (index: number) => {
      pause();
      setPlaybackState((prev) => ({ ...prev, currentIndex: index }));
      const event = events[index];
      if (event) setSelectedEvent(event);
    },
    [events, pause],
  );

  const changeSpeed = useCallback(
    (speed: number) => {
      setPlaybackState((prev) => ({ ...prev, speed }));
      if (playbackState.isPlaying) {
        pause();
        play();
      }
    },
    [playbackState.isPlaying, pause, play],
  );

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      autoTracker.disable();
      setIsRecording(false);
    } else {
      autoTracker.enable();
      setIsRecording(true);
    }
  }, [isRecording]);

  const handleClear = useCallback(() => {
    tracker.clear();
    pause();
    setPlaybackState({ isPlaying: false, currentIndex: 0, speed: 1 });
    setSelectedEvent(null);
    setEvents([]);
  }, [tracker, pause]);

  const exportTimeline = useCallback(() => {
    const json = tracker.export();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `timeline-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [tracker]);

  const importTimeline = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            tracker.import(event.target as string);
            setEvents(tracker.getEvents());
          } catch (err) {
            console.error("Failed to import:", err);
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  }, [tracker]);

  const filteredEvents = events.filter((event) => {
    if (filter !== "all" && event.type !== filter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const payloadStr = JSON.stringify(event.payload).toLowerCase();
      const idMatch = event.id.toLowerCase().includes(query);
      return payloadStr.includes(query) || idMatch;
    }
    return true;
  });

  const eventCounts = tracker.getEventCounts();

  // Sync theme with iframe
  useEffect(() => {
    const iframe = document.querySelector('.demo-frame') as HTMLIFrameElement;
    if (iframe) {
      iframe.onload = () => {
        iframe.contentWindow?.postMessage({ type: 'theme', dark: darkMode }, '*');
      };
    }
    // Also send message periodically in case iframe loads later
    const interval = setInterval(() => {
      iframe?.contentWindow?.postMessage({ type: 'theme', dark: darkMode }, '*');
    }, 100);
    return () => clearInterval(interval);
  }, [darkMode]);

  return (
    <div className={`app-container ${darkMode ? "dark" : "light"}`}>
      {/* Top Bar */}
      <header className="top-bar">
        <div className="top-bar-left">
          <div className="logo">
            <span className="logo-icon">🎬</span>
            <span className="logo-text">Timeline</span>
          </div>
          <div className={`status-indicator ${isRecording ? "recording" : ""}`}>
            <span className="status-dot" />
            <span className="status-text">
              {isRecording ? "Recording" : "Ready"}
            </span>
          </div>
        </div>

        <div className="top-bar-actions">
          <button
            className={`btn btn-record ${isRecording ? "active" : ""}`}
            onClick={toggleRecording}
          >
            <span className="btn-icon">{isRecording ? "⏹" : "⏺"}</span>
            <span className="btn-text">{isRecording ? "Stop" : "Record"}</span>
          </button>

          <div className="btn-group">
            <button
              className="btn btn-secondary"
              onClick={exportTimeline}
              title="Export"
            >
              📥
            </button>
            <button
              className="btn btn-secondary"
              onClick={importTimeline}
              title="Import"
            >
              📤
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setShowStats(!showStats)}
              title="Stats"
            >
              📊
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setDarkMode(!darkMode)}
              title="Theme"
            >
              {darkMode ? "☀️" : "🌙"}
            </button>
            <button
              className="btn btn-danger"
              onClick={handleClear}
              title="Clear"
            >
              🗑
            </button>
          </div>
        </div>
      </header>

      {/* Stats Overlay */}
      {showStats && (
        <Stats
          totalEvents={events.length}
          eventCounts={Object.fromEntries(eventCounts)}
          stats={tracker.getStats()}
          onClose={() => setShowStats(false)}
        />
      )}

      {/* Main Content */}
      <div className="main-wrapper">
        {/* Left Panel - Demo Area */}
        <div className="demo-panel">
          <div className="panel-header">
            <span className="panel-title">🧪 Demo Area</span>
          </div>
          <div className="panel-content">
            <iframe
              src="/demo.html"
              className="demo-frame"
              title="Demo Application"
            />
          </div>
        </div>

        {/* Right Panel - Timeline Debugger */}
        <div className="timeline-panel">
          {/* Timeline Visualization */}
          <div className="timeline-section">
            <Timeline
              events={events}
              currentIndex={playbackState.currentIndex}
              onSeek={seek}
            />
          </div>

          {/* Playback Controls */}
          <div className="playback-section">
            <PlaybackControls
              isPlaying={playbackState.isPlaying}
              speed={playbackState.speed}
              currentIndex={playbackState.currentIndex}
              totalEvents={events.length}
              onPlay={play}
              onPause={pause}
              onStop={stop}
              onSeek={seek}
              onSpeedChange={changeSpeed}
            />
          </div>

          {/* Events & Details */}
          <div className="content-section">
            <div
              className={`event-list-wrapper ${sidebarCollapsed ? "collapsed" : ""}`}
            >
              <EventList
                events={filteredEvents}
                allEvents={events}
                currentIndex={playbackState.currentIndex}
                selectedEvent={selectedEvent}
                filter={filter}
                searchQuery={searchQuery}
                onSelect={setSelectedEvent}
                onFilterChange={setFilter}
                onSearchChange={setSearchQuery}
                onCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
                isCollapsed={sidebarCollapsed}
              />
            </div>

            <div className="details-wrapper">
              <EventDetails
                event={selectedEvent}
                events={events}
                currentIndex={playbackState.currentIndex}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
