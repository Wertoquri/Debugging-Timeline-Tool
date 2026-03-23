import { RuntimeEvent } from '../tracker';

/**
 * Find events that are likely related to an error
 */
export function findErrorContext(
  events: RuntimeEvent[],
  errorIndex: number,
  lookback = 10
): RuntimeEvent[] {
  const context: RuntimeEvent[] = [];
  const startIndex = Math.max(0, errorIndex - lookback);
  
  for (let i = startIndex; i < errorIndex; i++) {
    context.push(events[i]);
  }
  
  return context;
}

/**
 * Find the likely root cause of an error
 * Looks for: failed API calls, state mutations before error
 */
export function findRootCause(
  events: RuntimeEvent[],
  errorIndex: number
): RuntimeEvent | null {
  for (let i = errorIndex - 1; i >= Math.max(0, errorIndex - 20); i--) {
    const event = events[i];
    
    // Failed API call
    if (event.type === 'api') {
      const status = event.payload.status as number;
      if (status && status >= 400) {
        return event;
      }
    }
    
    // Previous error
    if (event.type === 'error') {
      return event;
    }
  }
  
  return null;
}

/**
 * Build an event chain showing cause → effect relationships
 */
export function buildEventChain(
  events: RuntimeEvent[],
  startIndex: number,
  maxLength = 5
): RuntimeEvent[] {
  const chain: RuntimeEvent[] = [events[startIndex]];
  let currentIndex = startIndex;
  
  while (chain.length < maxLength && currentIndex < events.length - 1) {
    currentIndex++;
    const nextEvent = events[currentIndex];
    
    // Check if this event is related to the previous one
    const prevEvent = chain[chain.length - 1];
    
    if (isRelated(prevEvent, nextEvent)) {
      chain.push(nextEvent);
    }
  }
  
  return chain;
}

/**
 * Check if two events are likely related
 */
function isRelated(event1: RuntimeEvent, event2: RuntimeEvent): boolean {
  // Same type within 1 second
  if (event1.type === event2.type) {
    return Math.abs(event2.timestamp - event1.timestamp) < 1000;
  }
  
  // API → State change
  if (event1.type === 'api' && event2.type === 'state') {
    return Math.abs(event2.timestamp - event1.timestamp) < 2000;
  }
  
  // State change → Error
  if (event1.type === 'state' && event2.type === 'error') {
    return Math.abs(event2.timestamp - event1.timestamp) < 1000;
  }
  
  // API → Error
  if (event1.type === 'api' && event2.type === 'error') {
    return Math.abs(event2.timestamp - event1.timestamp) < 3000;
  }
  
  return false;
}

/**
 * Find suspicious patterns in events
 */
export function findSuspiciousPatterns(events: RuntimeEvent[]): Array<{
  type: string;
  description: string;
  events: RuntimeEvent[];
  severity: 'warning' | 'error';
}> {
  const patterns: Array<{
    type: string;
    description: string;
    events: RuntimeEvent[];
    severity: 'warning' | 'error';
  }> = [];
  
  // Rapid state changes (more than 5 in 1 second)
  const stateEvents = events.filter(e => e.type === 'state');
  for (let i = 0; i < stateEvents.length - 5; i++) {
    const window = stateEvents.slice(i, i + 5);
    const timeSpan = window[window.length - 1].timestamp - window[0].timestamp;
    
    if (timeSpan < 1000) {
      patterns.push({
        type: 'rapid_state_changes',
        description: `5 state changes in ${(timeSpan / 1000).toFixed(2)}s`,
        events: window,
        severity: 'warning',
      });
      break;
    }
  }
  
  // Error after API call
  for (let i = 0; i < events.length - 1; i++) {
    if (events[i].type === 'api' && events[i + 1].type === 'error') {
      const timeDiff = events[i + 1].timestamp - events[i].timestamp;
      if (timeDiff < 3000) {
        patterns.push({
          type: 'error_after_api',
          description: 'Error occurred shortly after API call',
          events: [events[i], events[i + 1]],
          severity: 'error',
        });
      }
    }
  }
  
  // Multiple errors in short time
  const errorEvents = events.filter(e => e.type === 'error');
  for (let i = 0; i < errorEvents.length - 2; i++) {
    const window = errorEvents.slice(i, i + 3);
    const timeSpan = window[window.length - 1].timestamp - window[0].timestamp;
    
    if (timeSpan < 5000) {
      patterns.push({
        type: 'error_cascade',
        description: `3 errors in ${(timeSpan / 1000).toFixed(2)}s`,
        events: window,
        severity: 'error',
      });
      break;
    }
  }
  
  return patterns;
}

/**
 * Group events by time proximity
 */
export function groupEventsByTime(
  events: RuntimeEvent[],
  thresholdMs = 5000
): Array<{
  start: number;
  end: number;
  events: RuntimeEvent[];
  label: string;
}> {
  const groups: Array<{
    start: number;
    end: number;
    events: RuntimeEvent[];
    label: string;
  }> = [];
  
  let currentGroup: RuntimeEvent[] = [];
  let groupStart = 0;
  
  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    
    if (currentGroup.length === 0) {
      currentGroup.push(event);
      groupStart = event.timestamp;
    } else {
      const lastEvent = currentGroup[currentGroup.length - 1];
      const timeDiff = event.timestamp - lastEvent.timestamp;
      
      if (timeDiff > thresholdMs) {
        // Start new group
        groups.push({
          start: groupStart,
          end: lastEvent.timestamp,
          events: [...currentGroup],
          label: formatGroupLabel(groupStart, currentGroup),
        });
        currentGroup = [event];
        groupStart = event.timestamp;
      } else {
        currentGroup.push(event);
      }
    }
  }
  
  // Add last group
  if (currentGroup.length > 0) {
    groups.push({
      start: groupStart,
      end: currentGroup[currentGroup.length - 1].timestamp,
      events: currentGroup,
      label: formatGroupLabel(groupStart, currentGroup),
    });
  }
  
  return groups;
}

function formatGroupLabel(start: number, events: RuntimeEvent[]): string {
  const errorCount = events.filter(e => e.type === 'error').length;
  const apiCount = events.filter(e => e.type === 'api').length;
  const stateCount = events.filter(e => e.type === 'state').length;
  
  const parts: string[] = [];
  if (errorCount > 0) parts.push(`${errorCount} error${errorCount > 1 ? 's' : ''}`);
  if (apiCount > 0) parts.push(`${apiCount} API`);
  if (stateCount > 0) parts.push(`${stateCount} state`);
  
  const time = new Date(start).toLocaleTimeString();
  
  if (parts.length === 0) return `Events at ${time}`;
  return `${parts.join(', ')} at ${time}`;
}

/**
 * Get events filtered by "smart" criteria
 */
export function getSmartFilteredEvents(
  events: RuntimeEvent[],
  mode: 'errors' | 'api' | 'state' | 'all'
): RuntimeEvent[] {
  if (mode === 'all') return events;
  
  const filtered = events.filter(e => e.type === mode);
  
  // For errors, include context events
  if (mode === 'errors') {
    const result = new Set<RuntimeEvent>();
    filtered.forEach((error, index) => {
      const originalIndex = events.findIndex(e => e.id === error.id);
      const context = findErrorContext(events, originalIndex, 5);
      context.forEach(e => result.add(e));
      result.add(error);
    });
    return Array.from(result).sort((a, b) => a.timestamp - b.timestamp);
  }
  
  return filtered;
}
