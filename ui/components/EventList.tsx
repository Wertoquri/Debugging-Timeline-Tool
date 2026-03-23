import React, { useState, useMemo, useCallback } from "react";
import type { RuntimeEvent } from "../../core";
import { groupEventsByTime } from "../../core/utils/eventAnalysis";
import { formatTime } from "../../core/utils/timeFormat";

interface EventListProps {
  events: RuntimeEvent[];
  allEvents: RuntimeEvent[];
  currentIndex: number;
  selectedEvent: RuntimeEvent | null;
  filter: string;
  searchQuery: string;
  onSelect: (event: RuntimeEvent) => void;
  onFilterChange: (filter: string) => void;
  onSearchChange: (query: string) => void;
  onCollapse: () => void;
  isCollapsed: boolean;
}

const EVENT_ICONS: Record<string, string> = {
  state: "🔄",
  function: "⚡",
  api: "🌐",
  error: "❌",
  async: "⏱",
};

const EVENT_COLORS: Record<string, string> = {
  state: "var(--warning)",
  function: "var(--purple)",
  api: "var(--info)",
  error: "var(--error)",
  async: "var(--success)",
};

interface EventRowProps {
  event: RuntimeEvent;
  index: number;
  isSelected: boolean;
  isPlayed: boolean;
  isError: boolean;
  onClick: () => void;
}

const EventRow: React.FC<EventRowProps> = React.memo(
  ({ event, index, isSelected, isPlayed, isError, onClick }) => {
    const severity = event.metadata?.severity || (event.type === "error" ? "error" : "info");

    return (
      <div
        className={`event-row ${isSelected ? "selected" : ""} ${
          isPlayed ? "played" : ""
        } ${severity === "error" ? "error-row" : ""}`}
        onClick={onClick}
        role="option"
        aria-selected={isSelected}
        tabIndex={0}
      >
        <div className="event-row-left">
          <span className="event-index">{index}</span>
          <span className="event-type-icon" title={event.type}>
            {EVENT_ICONS[event.type] || "📄"}
          </span>
        </div>

        <div className="event-row-content">
          <div className="event-row-main">
            <span
              className="event-type-label"
              style={{ color: EVENT_COLORS[event.type] }}
            >
              {event.type}
            </span>
            <span className="event-name-text">
              {event.payload.name ||
                event.payload.url ||
                event.payload.operation ||
                "Unnamed event"}
            </span>
          </div>
          <div className="event-row-meta">
            <span className="event-time">{formatTime(event.timestamp)}</span>
            {event.metadata?.duration && (
              <span className="event-duration">{event.metadata.duration}ms</span>
            )}
            {event.payload.status && (
              <span
                className={`status-badge status-${event.payload.status}`}
              >
                {event.payload.status}
              </span>
            )}
          </div>
        </div>

        {severity === "error" && (
          <span className="error-flag" title="Error">
            !
          </span>
        )}
      </div>
    );
  },
);

EventRow.displayName = "EventRow";

export const EventList: React.FC<EventListProps> = React.memo(
  ({
    events,
    allEvents,
    currentIndex,
    selectedEvent,
    filter,
    searchQuery,
    onSelect,
    onFilterChange,
    onSearchChange,
    onCollapse,
    isCollapsed,
  }) => {
    const [grouped, setGrouped] = useState(false);

    const groups = useMemo(() => {
      if (!grouped || events.length === 0) return null;
      return groupEventsByTime(events, 5000);
    }, [events, grouped]);

    const filteredEvents = useMemo(() => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return events.filter((event) => {
          const payloadStr = JSON.stringify(event.payload).toLowerCase();
          return (
            payloadStr.includes(query) || event.id.toLowerCase().includes(query)
          );
        });
      }
      if (filter !== "all") {
        return events.filter((event) => event.type === filter);
      }
      return events;
    }, [events, filter, searchQuery]);

    const toggleGrouped = useCallback(() => {
      setGrouped((prev) => !prev);
    }, []);

    if (isCollapsed) {
      return (
        <div className="event-list-panel collapsed">
          <button className="collapse-btn" onClick={onCollapse}>
            <span className="expand-icon">◀</span>
          </button>
        </div>
      );
    }

    return (
      <div className="event-list-panel">
        <div className="panel-top">
          <div className="panel-header-row">
            <div className="panel-title-group">
              <h3 className="panel-title">Events</h3>
              <span className="event-count">{filteredEvents.length}</span>
            </div>
            <div className="header-actions">
              <button
                className={`group-btn ${grouped ? "active" : ""}`}
                onClick={toggleGrouped}
                title="Group events by time"
              >
                📁
              </button>
              <button className="collapse-btn" onClick={onCollapse}>
                <span className="collapse-icon">▶</span>
              </button>
            </div>
          </div>

          <div className="filters-row">
            <select
              value={filter}
              onChange={(e) => onFilterChange(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Types</option>
              <option value="state">State</option>
              <option value="function">Function</option>
              <option value="api">API</option>
              <option value="error">Error</option>
              <option value="async">Async</option>
            </select>

            <div className="search-box">
              <input
                type="text"
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="search-input"
              />
              {searchQuery && (
                <button
                  className="clear-search"
                  onClick={() => onSearchChange("")}
                >
                  ×
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="event-list">
          {filteredEvents.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <div className="empty-title">
                {events.length === 0 ? "No events yet" : "No matches"}
              </div>
              <div className="empty-hint">
                {events.length === 0
                  ? "Start recording to capture events"
                  : "Try adjusting your filters"}
              </div>
            </div>
          ) : grouped && groups ? (
            <div className="grouped-list">
              {groups.map((group, groupIndex) => (
                <div
                  key={`group-${group.start}-${groupIndex}`}
                  className="event-group"
                >
                  <div className="group-header">
                    <span className="group-label">{group.label}</span>
                    <span className="group-count">
                      {group.events.length} events
                    </span>
                  </div>
                  <div className="group-events">
                    {group.events.map((event) => {
                      const originalIndex = allEvents.findIndex(
                        (e) => e.id === event.id
                      );
                      const isSelected = selectedEvent?.id === event.id;
                      const isPlayed = originalIndex < currentIndex;
                      const isError = event.type === "error";

                      return (
                        <EventRow
                          key={event.id}
                          event={event}
                          index={originalIndex}
                          isSelected={isSelected}
                          isPlayed={isPlayed}
                          isError={isError}
                          onClick={() => onSelect(event)}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="simple-list">
              {filteredEvents.map((event) => {
                const originalIndex = allEvents.findIndex(
                  (e) => e.id === event.id
                );
                const isSelected = selectedEvent?.id === event.id;
                const isPlayed = originalIndex < currentIndex;
                const isError = event.type === "error";

                return (
                  <EventRow
                    key={event.id}
                    event={event}
                    index={originalIndex}
                    isSelected={isSelected}
                    isPlayed={isPlayed}
                    isError={isError}
                    onClick={() => onSelect(event)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  },
);

EventList.displayName = "EventList";
