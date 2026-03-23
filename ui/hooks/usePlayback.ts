import { useState, useEffect, useCallback } from "react";
import { PlaybackEngine } from "../core/PlaybackEngine";
import { DebugEvent } from "../core/types";

interface UsePlaybackOptions {
  recorder: {
    getEvents: () => DebugEvent[];
    getStateAt: (timestamp: number) => Record<string, unknown>;
  };
  playback: PlaybackEngine;
}

export function usePlayback({ recorder, playback }: UsePlaybackOptions) {
  const [events, setEvents] = useState<DebugEvent[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState<DebugEvent | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setEvents(recorder.getEvents());

    const unsubscribe = recorder.subscribe((event) => {
      setEvents((prev) => [...prev, event]);
    });

    return unsubscribe;
  }, [recorder]);

  useEffect(() => {
    const updateState = () => {
      const state = playback.getState();
      setCurrentIndex(state.currentIndex);
      setIsPlaying(state.isPlaying);
      setSpeed(state.speed);
    };

    updateState();
    const interval = setInterval(updateState, 100);
    return () => clearInterval(interval);
  }, [playback]);

  const play = useCallback(() => {
    playback.play({ speed });
  }, [playback, speed]);

  const pause = useCallback(() => {
    playback.pause();
  }, [playback]);

  const seek = useCallback(
    (index: number) => {
      playback.seek(index);
      const event = recorder.getEvents()[index];
      if (event) setSelectedEvent(event);
    },
    [playback, recorder],
  );

  const changeSpeed = useCallback(
    (newSpeed: number) => {
      setSpeed(newSpeed);
      playback.setSpeed(newSpeed);
    },
    [playback],
  );

  const filteredEvents = events.filter((event) => {
    if (filter !== "all" && event.type !== filter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const payloadStr = JSON.stringify(event.payload).toLowerCase();
      if (!payloadStr.includes(query)) return false;
    }
    return true;
  });

  const stateAtCurrent = selectedEvent
    ? recorder.getStateAt(selectedEvent.timestamp)
    : {};

  const exportTimeline = () => {
    const json = JSON.stringify({ events }, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `timeline-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return {
    events: filteredEvents,
    allEvents: events,
    currentIndex,
    isPlaying,
    speed,
    selectedEvent,
    filter,
    searchQuery,
    stateAtCurrent,
    setSelectedEvent,
    setFilter,
    setSearchQuery,
    play,
    pause,
    seek,
    changeSpeed,
    exportTimeline,
  };
}
