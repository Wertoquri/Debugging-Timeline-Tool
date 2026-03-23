import type { RuntimeEvent } from '../tracker';

/**
 * Get context events before an error
 * Returns events that likely contributed to the error
 */
export function getErrorContext(
  events: RuntimeEvent[],
  errorIndex: number,
  windowSize: number = 20
): RuntimeEvent[] {
  if (errorIndex < 0 || errorIndex >= events.length) {
    return [];
  }

  const startIndex = Math.max(0, errorIndex - windowSize);
  const contextEvents = events.slice(startIndex, errorIndex + 1);

  // Filter to include only relevant events
  return filterRelevantEvents(contextEvents);
}

/**
 * Filter events to show only those relevant to understanding the error
 */
function filterRelevantEvents(events: RuntimeEvent[]): RuntimeEvent[] {
  const relevantTypes = new Set(['api', 'state', 'function', 'error', 'async']);
  
  // Always include API calls, state changes, and errors
  let filtered = events.filter(e => relevantTypes.has(e.type));
  
  // If we have too few events, include all
  if (filtered.length < 3) {
    return events;
  }
  
  // If we have too many, prioritize
  if (filtered.length > 15) {
    // Prioritize: errors > api > state > function > async
    const priority: Record<string, number> = {
      error: 0,
      api: 1,
      state: 2,
      function: 3,
      async: 4,
    };
    
    filtered.sort((a, b) => {
      const priorityA = priority[a.type] ?? 5;
      const priorityB = priority[b.type] ?? 5;
      return priorityA - priorityB;
    });
    
    filtered = filtered.slice(0, 15);
    filtered.sort((a, b) => a.timestamp - b.timestamp);
  }
  
  return filtered;
}

/**
 * Get the chain of events leading to an error
 * Identifies causal relationships between events
 */
export function getEventChain(
  events: RuntimeEvent[],
  errorIndex: number,
  maxLength: number = 5
): RuntimeEvent[] {
  if (errorIndex < 0 || errorIndex >= events.length) {
    return [];
  }

  const chain: RuntimeEvent[] = [events[errorIndex]];
  let currentIndex = errorIndex - 1;
  let lastEventType = events[errorIndex].type;

  while (chain.length < maxLength && currentIndex >= 0) {
    const event = events[currentIndex];
    
    // Check if this event is likely related to the chain
    if (isEventRelated(event, lastEventType, chain[0])) {
      chain.unshift(event);
      lastEventType = event.type;
    }
    
    currentIndex--;
  }

  return chain;
}

/**
 * Check if an event is likely related to another event
 */
function isEventRelated(
  event: RuntimeEvent,
  toEventType: string,
  errorEvent?: RuntimeEvent
): boolean {
  // API → State change (within 2 seconds)
  if (event.type === 'api' && toEventType === 'state') {
    return errorEvent ? (errorEvent.timestamp - event.timestamp) < 2000 : true;
  }
  
  // State → Error (within 1 second)
  if (event.type === 'state' && toEventType === 'error') {
    return errorEvent ? (errorEvent.timestamp - event.timestamp) < 1000 : true;
  }
  
  // Function → Error (within 1 second)
  if (event.type === 'function' && toEventType === 'error') {
    return errorEvent ? (errorEvent.timestamp - event.timestamp) < 1000 : true;
  }
  
  // API → Error (within 3 seconds)
  if (event.type === 'api' && toEventType === 'error') {
    return errorEvent ? (errorEvent.timestamp - event.timestamp) < 3000 : true;
  }
  
  // Same type events (within 1 second)
  if (event.type === toEventType) {
    return errorEvent ? (errorEvent.timestamp - event.timestamp) < 1000 : true;
  }
  
  return false;
}

/**
 * Find suspicious patterns that might indicate the root cause
 */
export interface SuspiciousPattern {
  type: 'failed_api' | 'rapid_state_changes' | 'error_cascade' | 'async_timeout' | 'function_error';
  description: string;
  events: RuntimeEvent[];
  severity: 'warning' | 'error';
  confidence: number;
}

export function findSuspiciousPatterns(
  events: RuntimeEvent[],
  errorIndex: number
): SuspiciousPattern[] {
  const patterns: SuspiciousPattern[] = [];
  const errorEvent = events[errorIndex];

  // Look back up to 50 events
  const lookback = events.slice(Math.max(0, errorIndex - 50), errorIndex);

  // Pattern 1: Failed API before error
  const failedApis = lookback.filter(e => 
    e.type === 'api' && 
    e.payload.status && 
    (e.payload.status as number) >= 400
  );
  
  if (failedApis.length > 0) {
    const lastFailedApi = failedApis[failedApis.length - 1];
    const timeDiff = errorEvent.timestamp - lastFailedApi.timestamp;
    
    if (timeDiff < 3000) {
      patterns.push({
        type: 'failed_api',
        description: `Failed API call (${lastFailedApi.payload.method} ${lastFailedApi.payload.url}) returned ${lastFailedApi.payload.status}`,
        events: [lastFailedApi],
        severity: 'error',
        confidence: 0.9,
      });
    }
  }

  // Pattern 2: Rapid state changes before error
  const stateEvents = lookback.filter(e => e.type === 'state');
  for (let i = 0; i < stateEvents.length - 4; i++) {
    const window = stateEvents.slice(i, i + 5);
    const timeSpan = window[window.length - 1].timestamp - window[0].timestamp;
    
    if (timeSpan < 1000) {
      patterns.push({
        type: 'rapid_state_changes',
        description: `5 state changes in ${(timeSpan / 1000).toFixed(2)}s - possible infinite loop or unstable state`,
        events: window,
        severity: 'warning',
        confidence: 0.7,
      });
      break;
    }
  }

  // Pattern 3: Multiple errors (cascade)
  const errorEvents = lookback.filter(e => e.type === 'error');
  if (errorEvents.length >= 2) {
    const lastTwoErrors = errorEvents.slice(-2);
    const timeDiff = lastTwoErrors[1].timestamp - lastTwoErrors[0].timestamp;
    
    if (timeDiff < 2000) {
      patterns.push({
        type: 'error_cascade',
        description: `${errorEvents.length} errors in quick succession - possible cascade failure`,
        events: errorEvents,
        severity: 'error',
        confidence: 0.8,
      });
    }
  }

  // Pattern 4: Function error
  if (errorEvent.payload.source === 'function' || errorEvent.payload.name?.includes('Function')) {
    const functionName = errorEvent.payload.name || 'anonymous';
    patterns.push({
      type: 'function_error',
      description: `Function "${functionName}" threw an error`,
      events: [errorEvent],
      severity: 'error',
      confidence: 0.95,
    });
  }

  return patterns.sort((a, b) => b.confidence - a.confidence);
}
