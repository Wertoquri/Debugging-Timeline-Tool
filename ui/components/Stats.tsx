import React from "react";

interface StatsProps {
  totalEvents: number;
  eventCounts: Record<string, number>;
  stats: {
    totalEvents: number;
    eventsPerType: Record<string, number>;
    uptime: number;
    eventsPerSecond: number;
  };
  onClose: () => void;
}

export const Stats: React.FC<StatsProps> = ({
  eventCounts,
  stats,
  onClose,
}) => {
  const formatUptime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  const typeIcons: Record<string, string> = {
    state: "🔄",
    function: "⚡",
    api: "🌐",
    error: "❌",
    async: "⏱",
  };

  const typeColors: Record<string, string> = {
    state: "#f59e0b",
    function: "#3b82f6",
    api: "#22c55e",
    error: "#ef4444",
    async: "#a855f7",
  };

  return (
    <div className="stats-overlay" onClick={onClose}>
      <div className="stats-modal" onClick={(e) => e.stopPropagation()}>
        <div className="stats-header">
          <h2>
            <span className="stats-icon">📊</span>
            Statistics
          </h2>
          <button className="close-btn" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="stats-cards">
          <div className="stat-card">
            <div className="stat-card-value">{stats.totalEvents}</div>
            <div className="stat-card-label">Total Events</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value">
              {stats.eventsPerSecond.toFixed(2)}
            </div>
            <div className="stat-card-label">Events/sec</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value">{formatUptime(stats.uptime)}</div>
            <div className="stat-card-label">Uptime</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value">{eventCounts.error || 0}</div>
            <div className="stat-card-label error">Errors</div>
          </div>
        </div>

        <div className="stats-breakdown">
          <h3 className="breakdown-title">Events by Type</h3>
          <div className="type-list">
            {Object.entries(eventCounts).map(([type, count]) => (
              <div key={type} className="type-item">
                <div className="type-item-header">
                  <div className="type-item-left">
                    <span className="type-emoji">
                      {typeIcons[type] || "📄"}
                    </span>
                    <span className="type-name">{type}</span>
                  </div>
                  <span className="type-count">{count}</span>
                </div>
                <div className="type-progress-bar">
                  <div
                    className="type-progress-fill"
                    style={{
                      width: `${stats.totalEvents > 0 ? (count / stats.totalEvents) * 100 : 0}%`,
                      backgroundColor: typeColors[type] || "#8b949e",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
