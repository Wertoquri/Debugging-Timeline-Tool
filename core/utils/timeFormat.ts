/**
 * Time formatting utilities
 */
export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString();
}

export function formatTimeWithMs(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.toLocaleTimeString()}.${date.getMilliseconds().toString().padStart(3, '0')}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1) return `${ms.toFixed(2)}ms`;
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
  const minutes = Math.floor(ms / 60000);
  const seconds = ((ms % 60000) / 1000).toFixed(0);
  return `${minutes}m ${seconds}s`;
}

export function formatRelativeTime(timestamp: number, baseTimestamp: number): string {
  const diff = timestamp - baseTimestamp;
  return formatDuration(diff);
}

/**
 * Format timestamp for display in timeline markers
 */
export function formatMarkerTime(timestamp: number, baseTimestamp: number): string {
  const diff = timestamp - baseTimestamp;
  if (diff < 1000) return `${diff}ms`;
  if (diff < 60000) return `${(diff / 1000).toFixed(1)}s`;
  return formatTime(timestamp);
}
