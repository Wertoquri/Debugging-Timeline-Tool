import React, { useState, useMemo } from "react";
import { RuntimeEvent } from "../../core";
import JSONViewer from "./JSONViewer";
import DiffViewer from "./DiffViewer";
import { ErrorAnalysis } from "./ErrorAnalysis";
import { useErrorReplay } from "../hooks/useErrorReplay";
import {
  findErrorContext,
  findRootCause,
  buildEventChain,
} from "../../core/utils/eventAnalysis";

interface EventDetailsProps {
  event: RuntimeEvent | null;
  events: RuntimeEvent[];
  currentIndex: number;
}

export const EventDetails: React.FC<EventDetailsProps> = ({
  event,
  events,
  currentIndex,
}) => {
  const [activeTab, setActiveTab] = useState<"payload" | "diff" | "context" | "analysis">(
    "payload",
  );
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({
    basic: true,
    payload: true,
    metadata: false,
  });

  // Error replay hook
  const errorIndex = event ? events.findIndex(e => e.id === event.id) : -1;
  const isError = event?.type === 'error';

  const {
    contextEvents,
    chain,
    isReplaying,
    currentIndex: replayIndex,
    startReplay,
    stopReplay,
    seekTo,
    speed,
    setSpeed,
    progress,
  } = useErrorReplay(events, errorIndex, { windowSize: 20, autoPlay: false });

  // Compute context for context tab
  const context = useMemo(() => {
    if (!isError || errorIndex < 0) return null;
    const errorContext = events.slice(Math.max(0, errorIndex - 10), errorIndex);
    const rootCause = errorContext.length > 0 ? errorContext[errorContext.length - 1] : null;
    const eventChain = events.slice(Math.max(0, errorIndex - 5), errorIndex + 1);
    return { errorContext, rootCause, eventChain };
  }, [isError, errorIndex, events]);

  if (!event) {
    return (
      <div className="event-details-panel">
        <div className="details-empty">
          <div className="empty-illustration">👈</div>
          <h3 className="empty-title">Select an event</h3>
          <p className="empty-subtitle">
            Click on any event in the list to view its details
          </p>
        </div>
      </div>
    );
  }

  const severityColors: Record<string, string> = {
    info: "severity-info",
    warning: "severity-warning",
    error: "severity-error",
  };

  const severity =
    event.metadata?.severity || (event.type === "error" ? "error" : "info");
  const eventIndex = events.findIndex((e) => e.id === event.id);

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <div className="event-details-panel">
      <div className="details-header">
        <div className="details-title-group">
          <h3 className="details-title">Event Details</h3>
          <span className={`severity-badge ${severityColors[severity]}`}>
            {severity.toUpperCase()}
          </span>
        </div>
        <div className="event-nav">
          <span className="event-number">#{eventIndex}</span>
        </div>
      </div>

      {/* Quick Info Cards */}
      <div className="info-cards">
        <div className="info-card">
          <span className="info-card-icon">📋</span>
          <div className="info-card-content">
            <span className="info-card-label">Type</span>
            <span className="info-card-value type-tag">{event.type}</span>
          </div>
        </div>
        <div className="info-card">
          <span className="info-card-icon">🕐</span>
          <div className="info-card-content">
            <span className="info-card-label">Time</span>
            <span className="info-card-value">
              {new Date(event.timestamp).toLocaleTimeString()}
            </span>
          </div>
        </div>
        {event.metadata?.duration && (
          <div className="info-card">
            <span className="info-card-icon">⏱</span>
            <div className="info-card-content">
              <span className="info-card-label">Duration</span>
              <span className="info-card-value">
                {event.metadata.duration}ms
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="details-tabs">
        <button
          className={`tab-btn ${activeTab === "payload" ? "active" : ""}`}
          onClick={() => setActiveTab("payload")}
        >
          📦 Payload
        </button>
        {event.type === "state" && (
          <button
            className={`tab-btn ${activeTab === "diff" ? "active" : ""}`}
            onClick={() => setActiveTab("diff")}
          >
            🔄 Diff
          </button>
        )}
        <button
          className={`tab-btn ${activeTab === "context" ? "active" : ""}`}
          onClick={() => setActiveTab("context")}
        >
          🔍 Context
        </button>
        {isError && (
          <button
            className={`tab-btn ${activeTab === "analysis" ? "active" : ""}`}
            onClick={() => setActiveTab("analysis")}
          >
            🧠 Analysis
          </button>
        )}
      </div>

      {/* Replay Button (for errors) */}
      {isError && (
        <div className="replay-controls">
          <button
            className={`replay-btn ${isReplaying ? 'playing' : ''}`}
            onClick={isReplaying ? stopReplay : startReplay}
          >
            {isReplaying ? '⏸ Pause Replay' : '▶ Replay Error'}
          </button>
          {isReplaying && (
            <div className="replay-progress">
              <div className="progress-bar" style={{ width: `${progress}%` }} />
              <span className="progress-text">{contextEvents.length > 0 ? replayIndex + 1 : 0} / {contextEvents.length}</span>
            </div>
          )}
          <select
            className="replay-speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>
        </div>
      )}

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === "payload" && (
          <div className="tab-panel">
            <div className="detail-group">
              <div
                className="group-header"
                onClick={() => toggleSection("payload")}
              >
                <span className="group-title">JSON View</span>
                <span className="group-toggle">
                  {expandedSections.payload ? "−" : "+"}
                </span>
              </div>
              {expandedSections.payload && (
                <div className="code-block-wrapper">
                  <JSONViewer data={event.payload} />
                </div>
              )}
            </div>

            <div className="detail-actions">
              <button
                className="action-btn-icon"
                onClick={() => {
                  navigator.clipboard.writeText(
                    JSON.stringify(event.payload, null, 2),
                  );
                }}
              >
                📋 Copy
              </button>
              <button
                className="action-btn-icon"
                onClick={() => {
                  const blob = new Blob(
                    [JSON.stringify(event.payload, null, 2)],
                    { type: "application/json" },
                  );
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `payload-${event.id}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                ⬇ Download
              </button>
            </div>
          </div>
        )}

        {activeTab === "diff" && event.type === "state" && (
          <div className="tab-panel">
            <DiffViewer
              oldValue={event.payload.prevState}
              newValue={event.payload.nextState}
            />
          </div>
        )}

        {activeTab === "context" && context && (
          <div className="tab-panel context-panel">
            {/* Root Cause */}
            {context.rootCause && (
              <div className="context-section">
                <h4 className="context-title">⚠️ Likely Root Cause</h4>
                <div className="context-event" onClick={() => {}}>
                  <span className="context-event-type">
                    {context.rootCause.type}
                  </span>
                  <span className="context-event-summary">
                    {context.rootCause.payload.name ||
                      context.rootCause.payload.url ||
                      context.rootCause.payload.operation}
                  </span>
                  <span className="context-event-time">
                    {new Date(context.rootCause.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            )}

            {/* Event Chain */}
            {context.eventChain.length > 1 && (
              <div className="context-section">
                <h4 className="context-title">🔗 Event Chain</h4>
                <div className="event-chain">
                  {context.eventChain.map((chainEvent, index) => (
                    <React.Fragment key={chainEvent.id}>
                      <div className="chain-event">
                        <span className="chain-event-icon">
                          {chainEvent.type === "api" && "🌐"}
                          {chainEvent.type === "state" && "🔄"}
                          {chainEvent.type === "error" && "❌"}
                          {chainEvent.type === "function" && "⚡"}
                          {chainEvent.type === "async" && "⏱"}
                        </span>
                        <span className="chain-event-type">
                          {chainEvent.type}
                        </span>
                      </div>
                      {index < context.eventChain.length - 1 && (
                        <div className="chain-arrow">↓</div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Events */}
            <div className="context-section">
              <h4 className="context-title">📜 Last 10 Events Before This</h4>
              <div className="context-events-list">
                {context.errorContext.slice(0, 10).map((ctxEvent, index) => (
                  <div key={ctxEvent.id} className="context-event-mini">
                    <span className="context-event-index">
                      {eventIndex - context.errorContext.length + index}
                    </span>
                    <span className="context-event-type-mini">
                      {ctxEvent.type}
                    </span>
                    <span className="context-event-time-mini">
                      {new Date(ctxEvent.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "analysis" && isError && (
          <div className="tab-panel">
            <ErrorAnalysis event={event} events={events} />
          </div>
        )}
      </div>

      {/* Event ID */}
      <div className="detail-group">
        <div className="group-label">Event ID</div>
        <code className="event-id-code">{event.id}</code>
      </div>

      {/* Metadata Section */}
      {event.metadata && Object.keys(event.metadata).length > 0 && (
        <div className="detail-group">
          <div
            className="group-header"
            onClick={() => toggleSection("metadata")}
          >
            <span className="group-title">🏷️ Metadata</span>
            <span className="group-toggle">
              {expandedSections.metadata ? "−" : "+"}
            </span>
          </div>
          {expandedSections.metadata && (
            <div className="code-block-wrapper">
              <JSONViewer data={event.metadata} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
