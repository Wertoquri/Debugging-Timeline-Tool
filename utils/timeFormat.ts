export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString();
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString();
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatRelativeTime(
  timestamp: number,
  baseTimestamp: number,
): string {
  const diff = timestamp - baseTimestamp;
  if (diff < 0) return "before start";
  return formatDuration(diff);
}
