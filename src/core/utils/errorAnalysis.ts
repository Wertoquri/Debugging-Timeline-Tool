import type { RuntimeEvent } from '../tracker';
import { getEventChain, findSuspiciousPatterns, getErrorContext } from './errorReplay';

export interface ErrorAnalysisResult {
  rootCause: {
    type: string;
    description: string;
    event: RuntimeEvent | null;
  };
  chain: RuntimeEvent[];
  patterns: Array<{
    type: string;
    description: string;
    severity: 'warning' | 'error';
  }>;
  confidence: number;
  summary: string;
}

/**
 * Analyze an error to find the root cause
 */
export function analyzeError(
  events: RuntimeEvent[],
  errorIndex: number
): ErrorAnalysisResult {
  if (errorIndex < 0 || errorIndex >= events.length) {
    return createEmptyResult();
  }

  const errorEvent = events[errorIndex];
  const context = getErrorContext(events, errorIndex, 50);
  const chain = getEventChain(events, errorIndex, 5);
  const patterns = findSuspiciousPatterns(events, errorIndex);

  // Determine root cause
  const rootCause = determineRootCause(context, errorEvent);

  // Generate summary
  const summary = generateSummary(rootCause, patterns, chain.length);

  return {
    rootCause,
    chain,
    patterns: patterns.map(p => ({
      type: p.type,
      description: p.description,
      severity: p.severity,
    })),
    confidence: calculateConfidence(rootCause, patterns),
    summary,
  };
}

/**
 * Determine the most likely root cause
 */
function determineRootCause(
  context: RuntimeEvent[],
  errorEvent: RuntimeEvent
): { type: string; description: string; event: RuntimeEvent | null } {
  // Look for failed API calls
  const failedApis = context.filter(e =>
    e.type === 'api' &&
    e.payload.status &&
    (e.payload.status as number) >= 400
  );

  if (failedApis.length > 0) {
    const lastFailedApi = failedApis[failedApis.length - 1];
    return {
      type: 'api_error',
      description: `Failed API request (${lastFailedApi.payload.method} ${lastFailedApi.payload.url}) returned status ${lastFailedApi.payload.status}`,
      event: lastFailedApi,
    };
  }

  // Look for state mutations before error
  const stateChanges = context.filter(e => e.type === 'state');
  if (stateChanges.length > 0) {
    const lastStateChange = stateChanges[stateChanges.length - 1];
    const timeDiff = errorEvent.timestamp - lastStateChange.timestamp;
    
    if (timeDiff < 500) {
      return {
        type: 'state_mutation',
        description: `State change "${lastStateChange.payload.path || lastStateChange.payload.name}" occurred ${timeDiff}ms before error`,
        event: lastStateChange,
      };
    }
  }

  // Look for function errors
  if (errorEvent.payload.source === 'function' || errorEvent.payload.operation === 'call_error') {
    return {
      type: 'function_error',
      description: `Function "${errorEvent.payload.name || 'anonymous'}" threw an error: ${errorEvent.payload.error}`,
      event: errorEvent,
    };
  }

  // Look for async issues
  const asyncEvents = context.filter(e => e.type === 'async');
  if (asyncEvents.length > 0) {
    return {
      type: 'async_issue',
      description: `Async operation (${asyncEvents[asyncEvents.length - 1].payload.operation}) may have caused timing issue`,
      event: asyncEvents[asyncEvents.length - 1],
    };
  }

  // Default: unknown
  return {
    type: 'unknown',
    description: 'Unable to determine root cause automatically',
    event: null,
  };
}

/**
 * Calculate confidence score for the analysis
 */
function calculateConfidence(
  rootCause: { type: string; event: RuntimeEvent | null },
  patterns: Array<{ severity: 'warning' | 'error' }>
): number {
  let confidence = 0.5; // Base confidence

  // Boost for known patterns
  if (rootCause.type === 'api_error') confidence += 0.3;
  if (rootCause.type === 'function_error') confidence += 0.25;
  if (rootCause.type === 'state_mutation') confidence += 0.2;

  // Boost for error patterns
  const errorPatterns = patterns.filter(p => p.severity === 'error').length;
  confidence += errorPatterns * 0.1;

  return Math.min(confidence, 0.99);
}

/**
 * Generate human-readable summary
 */
function generateSummary(
  rootCause: { type: string; description: string },
  patterns: Array<{ severity: 'warning' | 'error' }>,
  chainLength: number
): string {
  const parts: string[] = [];

  // Root cause summary
  if (rootCause.type === 'api_error') {
    parts.push('API failure detected');
  } else if (rootCause.type === 'state_mutation') {
    parts.push('State mutation triggered error');
  } else if (rootCause.type === 'function_error') {
    parts.push('Function execution failed');
  } else if (rootCause.type === 'async_issue') {
    parts.push('Async timing issue');
  }

  // Pattern summary
  const errorCount = patterns.filter(p => p.severity === 'error').length;
  const warningCount = patterns.filter(p => p.severity === 'warning').length;

  if (errorCount > 1) {
    parts.push(`${errorCount} errors in sequence`);
  }
  if (warningCount > 0) {
    parts.push(`${warningCount} warning${warningCount > 1 ? 's' : ''} detected`);
  }

  // Chain summary
  if (chainLength > 3) {
    parts.push(`Long event chain (${chainLength} events)`);
  }

  return parts.join(' • ');
}

/**
 * Create empty result for invalid cases
 */
function createEmptyResult(): ErrorAnalysisResult {
  return {
    rootCause: {
      type: 'unknown',
      description: 'No analysis available',
      event: null,
    },
    chain: [],
    patterns: [],
    confidence: 0,
    summary: 'Unable to analyze - insufficient data',
  };
}

/**
 * Get a quick analysis preview (for tooltips, etc.)
 */
export function getErrorPreview(
  events: RuntimeEvent[],
  errorIndex: number
): string {
  const analysis = analyzeError(events, errorIndex);
  
  if (analysis.rootCause.type === 'api_error') {
    return `API Error: ${analysis.rootCause.description}`;
  }
  
  if (analysis.rootCause.type === 'function_error') {
    return `Function Error: ${analysis.rootCause.description}`;
  }
  
  return analysis.summary || 'Error occurred';
}
