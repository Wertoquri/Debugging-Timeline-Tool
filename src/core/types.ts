export type EventType = 'state' | 'function' | 'api' | 'error';

export interface DebugEvent {
  id: string;
  timestamp: number;
  type: EventType;
  payload: {
    name?: string;
    data?: unknown;
    url?: string;
    method?: string;
    status?: number;
    error?: string;
    prevState?: unknown;
    nextState?: unknown;
    [key: string]: unknown;
  };
}

export interface StateSnapshot {
  eventId: string;
  timestamp: number;
  state: Record<string, unknown>;
}

export interface PlaybackOptions {
  speed?: number;
  onEvent?: (event: DebugEvent) => void;
  onComplete?: () => void;
}

export interface PlaybackState {
  isPlaying: boolean;
  currentIndex: number;
  totalEvents: number;
  speed: number;
}
