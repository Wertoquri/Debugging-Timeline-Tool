import { useState, useCallback, useEffect } from 'react';
import type { RuntimeEvent } from '../../core';
import { getErrorContext, getEventChain } from '../../core/utils/errorReplay';

interface UseErrorReplayOptions {
  windowSize?: number;
  playbackSpeed?: number;
  autoPlay?: boolean;
}

interface UseErrorReplayReturn {
  contextEvents: RuntimeEvent[];
  chain: RuntimeEvent[];
  isReplaying: boolean;
  currentIndex: number;
  errorIndex: number;
  startReplay: () => void;
  stopReplay: () => void;
  seekTo: (index: number) => void;
  setSpeed: (speed: number) => void;
  speed: number;
  progress: number;
}

export function useErrorReplay(
  events: RuntimeEvent[],
  errorIndex: number,
  options: UseErrorReplayOptions = {}
): UseErrorReplayReturn {
  const {
    windowSize = 20,
    playbackSpeed = 1,
    autoPlay = false,
  } = options;

  const [contextEvents, setContextEvents] = useState<RuntimeEvent[]>([]);
  const [chain, setChain] = useState<RuntimeEvent[]>([]);
  const [isReplaying, setIsReplaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState(playbackSpeed);

  // Calculate context when error changes
  useEffect(() => {
    if (errorIndex >= 0 && events.length > 0) {
      const context = getErrorContext(events, errorIndex, windowSize);
      const eventChain = getEventChain(events, errorIndex, 5);
      setContextEvents(context);
      setChain(eventChain);
      setCurrentIndex(0);
    }
  }, [errorIndex, events, windowSize]);

  // Auto-play if enabled
  useEffect(() => {
    if (autoPlay && contextEvents.length > 0) {
      startReplay();
    }
  }, [autoPlay, contextEvents.length]);

  // Playback logic
  useEffect(() => {
    if (!isReplaying) return;

    const interval = setInterval(() => {
      setCurrentIndex(prev => {
        if (prev >= contextEvents.length - 1) {
          setIsReplaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1000 / speed);

    return () => clearInterval(interval);
  }, [isReplaying, speed, contextEvents.length]);

  const startReplay = useCallback(() => {
    setCurrentIndex(0);
    setIsReplaying(true);
  }, []);

  const stopReplay = useCallback(() => {
    setIsReplaying(false);
  }, []);

  const seekTo = useCallback((index: number) => {
    setCurrentIndex(Math.max(0, Math.min(index, contextEvents.length - 1)));
    setIsReplaying(false);
  }, [contextEvents.length]);

  const setPlaybackSpeed = useCallback((newSpeed: number) => {
    setSpeed(Math.max(0.25, Math.min(newSpeed, 4)));
  }, []);

  const progress = contextEvents.length > 0
    ? (currentIndex / (contextEvents.length - 1)) * 100
    : 0;

  return {
    contextEvents,
    chain,
    isReplaying,
    currentIndex,
    errorIndex,
    startReplay,
    stopReplay,
    seekTo,
    setSpeed,
    speed,
    progress,
  };
}
