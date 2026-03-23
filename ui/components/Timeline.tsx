import React, { useState, useMemo, useCallback } from "react";
import { RuntimeEvent } from "../../core";
import { formatMarkerTime } from "../../core/utils/timeFormat";

interface TimelineProps {
  events: RuntimeEvent[];
  currentIndex: number;
  onSeek: (index: number) => void;
}

const ZOOM_LEVELS = [0.5, 1, 2, 4, 8];

const EVENT_ICONS: Record<string, string> = {
  state: "🔄",
  function: "⚡",
  api: "🌐",
  error: "❌",
  async: "⏱",
};

const EVENT_COLORS: Record<string, string> = {
  state: "#f59e0b",
  function: "#8b5cf6",
  api: "#3b82f6",
  error: "#ef4444",
  async: "#10b981",
};

export const Timeline: React.FC<TimelineProps> = React.memo(
  ({ events, currentIndex, onSeek }) => {
    const [zoomLevel, setZoomLevel] = useState(1);
    const [hoveredMarker, setHoveredMarker] = useState<number | null>(null);

    const minTime = events[0]?.timestamp || 0;
    const maxTime = events[events.length - 1]?.timestamp || 0;
    const timeRange = maxTime - minTime || 1;

    const getPosition = useCallback(
      (timestamp: number): number => {
        return ((timestamp - minTime) / timeRange) * 100;
      },
      [minTime, timeRange],
    );

    const handleZoomIn = useCallback(() => {
      setZoomLevel((prev) => {
        const currentIndex = ZOOM_LEVELS.indexOf(prev);
        return ZOOM_LEVELS[Math.min(currentIndex + 1, ZOOM_LEVELS.length - 1)];
      });
    }, []);

    const handleZoomOut = useCallback(() => {
      setZoomLevel((prev) => {
        const currentIndex = ZOOM_LEVELS.indexOf(prev);
        return ZOOM_LEVELS[Math.max(currentIndex - 1, 0)];
      });
    }, []);

    const errorCount = useMemo(
      () => events.filter((e) => e.type === "error").length,
      [events],
    );

    const visibleEvents = useMemo(() => {
      if (zoomLevel === 1) return events;

      // Show more events when zoomed in
      const windowSize = Math.max(100, events.length / zoomLevel);
      const centerIndex = Math.min(currentIndex, events.length - 1);
      const start = Math.max(0, centerIndex - Math.floor(windowSize / 2));
      const end = Math.min(events.length, start + windowSize);

      return events.slice(start, end);
    }, [events, zoomLevel, currentIndex]);

    if (events.length === 0) {
      return (
        <div className="timeline-container">
          <div className="timeline-header">
            <div className="timeline-controls">
              <span className="control-label">Zoom:</span>
              <div className="zoom-controls">
                <button onClick={handleZoomOut} className="zoom-btn" disabled>
                  −
                </button>
                <button onClick={handleZoomIn} className="zoom-btn" disabled>
                  +
                </button>
              </div>
            </div>
          </div>
          <div className="timeline-empty">
            <div className="timeline-empty-icon">📍</div>
            <span>Start recording to see events on timeline</span>
          </div>
        </div>
      );
    }

    return (
      <div className="timeline-container">
        <div className="timeline-header">
          <div className="timeline-controls">
            <span className="control-label">Zoom:</span>
            <div className="zoom-controls">
              <button
                onClick={handleZoomOut}
                className="zoom-btn"
                disabled={zoomLevel <= ZOOM_LEVELS[0]}
              >
                −
              </button>
              <div className="zoom-indicator">
                {ZOOM_LEVELS.map((level, i) => (
                  <div
                    key={level}
                    className={`zoom-dot ${zoomLevel === level ? "active" : ""}`}
                  />
                ))}
              </div>
              <button
                onClick={handleZoomIn}
                className="zoom-btn"
                disabled={zoomLevel >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
              >
                +
              </button>
            </div>
          </div>

          <div className="timeline-quick-stats">
            <span className="quick-stat">
              <span className="stat-dot all"></span>
              {events.length} events
            </span>
            {errorCount > 0 && (
              <span className="quick-stat error">
                <span className="stat-dot error"></span>
                {errorCount} errors
              </span>
            )}
            <span className="quick-stat current">
              <span className="stat-dot current"></span>#{currentIndex}
            </span>
          </div>
        </div>

        <div className="timeline-track-wrapper">
          <div
            className="timeline-track"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const percentage = x / rect.width;
              const targetIndex = Math.round(percentage * (events.length - 1));
              onSeek(targetIndex);
            }}
            style={{ cursor: "pointer" }}
          >
            {/* Time markers */}
            <div className="time-markers">
              <span className="time-label">
                {new Date(minTime).toLocaleTimeString()}
              </span>
              <span className="time-label">
                {new Date(maxTime).toLocaleTimeString()}
              </span>
            </div>

            {/* Progress fill */}
            <div
              className="timeline-progress-fill"
              style={{
                width:
                  currentIndex > 0
                    ? `${getPosition(events[Math.min(currentIndex - 1, events.length - 1)]?.timestamp || minTime)}%`
                    : "0%",
              }}
            />

            {/* Event markers */}
            {visibleEvents.map((event, index) => {
              const originalIndex = events.findIndex((e) => e.id === event.id);
              const position = getPosition(event.timestamp);
              const isPlayed = originalIndex < currentIndex;
              const isCurrent = originalIndex === currentIndex;
              const isError = event.type === "error";
              const isHovered = hoveredMarker === originalIndex;

              return (
                <div
                  key={event.id}
                  className={`timeline-marker ${isPlayed ? "played" : ""} ${isCurrent ? "active" : ""} ${isError ? "is-error" : ""}`}
                  style={{
                    left: `${position}%`,
                    transform: `translateX(-50%) scale(${isHovered || isCurrent ? 1.3 : 1})`,
                    zIndex: isHovered || isCurrent ? 10 : 1,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeek(originalIndex);
                  }}
                  onMouseEnter={() => setHoveredMarker(originalIndex)}
                  onMouseLeave={() => setHoveredMarker(null)}
                >
                  <div
                    className="marker-pin"
                    style={{
                      backgroundColor: EVENT_COLORS[event.type] || "#8b949e",
                    }}
                  />

                  {/* Hover tooltip */}
                  {isHovered && (
                    <div className="marker-tooltip">
                      <div className="tooltip-type">{event.type}</div>
                      <div className="tooltip-time">
                        {formatMarkerTime(event.timestamp, minTime)}
                      </div>
                      {event.payload.name ||
                      event.payload.url ||
                      event.payload.operation ? (
                        <div className="tooltip-summary">
                          {event.payload.name ||
                            event.payload.url ||
                            event.payload.operation}
                        </div>
                      ) : null}
                    </div>
                  )}

                  {isError && <div className="error-glow" />}
                </div>
              );
            })}

            {/* Playhead */}
            {currentIndex > 0 && currentIndex <= events.length && (
              <div
                className="playhead"
                style={{
                  left: `${getPosition(events[currentIndex - 1]?.timestamp || minTime)}%`,
                }}
              >
                <div className="playhead-line" />
                <div className="playhead-handle">▶</div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  },
);
