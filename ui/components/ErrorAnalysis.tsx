import React, { useMemo } from 'react';
import type { RuntimeEvent } from '../../core';
import { analyzeError } from '../../core/utils/errorAnalysis';

interface ErrorAnalysisProps {
  event: RuntimeEvent | null;
  events: RuntimeEvent[];
}

const EVENT_ICONS: Record<string, string> = {
  api: '🌐',
  state: '🔄',
  function: '⚡',
  error: '❌',
  async: '⏱',
};

const EVENT_COLORS: Record<string, string> = {
  api: 'var(--info)',
  state: 'var(--warning)',
  function: 'var(--purple)',
  error: 'var(--error)',
  async: 'var(--success)',
};

export const ErrorAnalysis: React.FC<ErrorAnalysisProps> = ({ event, events }) => {
  const analysis = useMemo(() => {
    if (!event) return null;
    const errorIndex = events.findIndex(e => e.id === event.id);
    if (errorIndex < 0) return null;
    return analyzeError(events, errorIndex);
  }, [event, events]);

  if (!event || !analysis) {
    return (
      <div className="error-analysis-empty">
        Select an error event to see analysis
      </div>
    );
  }

  const { rootCause, chain, patterns, confidence, summary } = analysis;

  return (
    <div className="error-analysis">
      {/* Summary Card */}
      <div className="analysis-section">
        <h4 className="analysis-section-title">🔍 Analysis Summary</h4>
        <div className="analysis-summary">{summary}</div>
        
        {/* Confidence Badge */}
        <div className="confidence-badge">
          <span className="confidence-label">Confidence:</span>
          <span className={`confidence-value ${confidence > 0.7 ? 'high' : confidence > 0.4 ? 'medium' : 'low'}`}>
            {(confidence * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Root Cause */}
      <div className="analysis-section">
        <h4 className="analysis-section-title">⚠️ Root Cause</h4>
        <div className={`root-cause-card ${rootCause.type === 'unknown' ? 'unknown' : 'found'}`}>
          <div className="root-cause-icon">
            {rootCause.type === 'api_error' && '🌐'}
            {rootCause.type === 'state_mutation' && '🔄'}
            {rootCause.type === 'function_error' && '⚡'}
            {rootCause.type === 'async_issue' && '⏱'}
            {rootCause.type === 'unknown' && '❓'}
          </div>
          <div className="root-cause-content">
            <div className="root-cause-type">{formatRootCauseType(rootCause.type)}</div>
            <div className="root-cause-description">{rootCause.description}</div>
          </div>
        </div>
      </div>

      {/* Event Chain */}
      {chain.length > 0 && (
        <div className="analysis-section">
          <h4 className="analysis-section-title">🔗 Event Chain</h4>
          <div className="event-chain-visual">
            {chain.map((chainEvent, index) => (
              <React.Fragment key={chainEvent.id}>
                <div
                  className={`chain-event-card ${chainEvent.type === 'error' ? 'is-error' : ''}`}
                  title={`${chainEvent.type}: ${chainEvent.payload.name || chainEvent.payload.url || ''}`}
                >
                  <span className="chain-event-icon">
                    {EVENT_ICONS[chainEvent.type] || '📄'}
                  </span>
                  <span className="chain-event-type">{chainEvent.type}</span>
                  <span className="chain-event-time">
                    {new Date(chainEvent.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                {index < chain.length - 1 && (
                  <div className="chain-arrow">↓</div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Patterns */}
      {patterns.length > 0 && (
        <div className="analysis-section">
          <h4 className="analysis-section-title">📊 Detected Patterns</h4>
          <div className="patterns-list">
            {patterns.map((pattern, index) => (
              <div
                key={index}
                className={`pattern-item ${pattern.severity}`}
              >
                <span className={`pattern-badge ${pattern.severity}`}>
                  {pattern.severity === 'error' ? '❌' : '⚠️'}
                </span>
                <span className="pattern-description">{pattern.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {patterns.length > 0 && rootCause.type !== 'unknown' && (
        <div className="analysis-section">
          <h4 className="analysis-section-title">💡 Recommendations</h4>
          <div className="recommendations">
            {rootCause.type === 'api_error' && (
              <div className="recommendation-item">
                • Check API endpoint availability and response handling
              </div>
            )}
            {rootCause.type === 'state_mutation' && (
              <div className="recommendation-item">
                • Review state mutations and add error boundaries
              </div>
            )}
            {rootCause.type === 'function_error' && (
              <div className="recommendation-item">
                • Add try-catch blocks and validate function inputs
              </div>
            )}
            {patterns.some(p => p.type === 'error_cascade') && (
              <div className="recommendation-item">
                • Implement error isolation to prevent cascade failures
              </div>
            )}
            {patterns.some(p => p.type === 'rapid_state_changes') && (
              <div className="recommendation-item">
                • Add debouncing or throttling to state updates
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

function formatRootCauseType(type: string): string {
  const formats: Record<string, string> = {
    api_error: 'API Error',
    state_mutation: 'State Mutation',
    function_error: 'Function Error',
    async_issue: 'Async Issue',
    unknown: 'Unknown',
  };
  return formats[type] || type;
}
