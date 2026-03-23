import React, { useCallback } from "react";

interface PlaybackControlsProps {
  isPlaying: boolean;
  speed: number;
  currentIndex: number;
  totalEvents: number;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onSeek: (index: number) => void;
  onSpeedChange: (speed: number) => void;
}

export const PlaybackControls: React.FC<PlaybackControlsProps> = React.memo(
  ({
    isPlaying,
    speed,
    currentIndex,
    totalEvents,
    onPlay,
    onPause,
    onStop,
    onSeek,
    onSpeedChange,
  }) => {
    const speeds = [0.25, 0.5, 1, 1.5, 2, 3, 4];

    const handleScrubberChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        onSeek(Number(e.target.value));
      },
      [onSeek],
    );

    const handleSpeedChange = useCallback(
      (e: React.ChangeEvent<HTMLSelectElement>) => {
        onSpeedChange(Number(e.target.value));
      },
      [onSpeedChange],
    );

    return (
      <div className="playback-controls">
        <div className="playback-buttons">
          <button
            className="control-btn"
            onClick={() => onSeek(0)}
            title="Start"
            aria-label="Go to start"
          >
            ⏮
          </button>
          <button
            className="control-btn"
            onClick={onStop}
            title="Stop"
            aria-label="Stop"
          >
            ⏹
          </button>
          <button
            className={`control-btn play-btn ${isPlaying ? "playing" : ""}`}
            onClick={isPlaying ? onPause : onPlay}
            title={isPlaying ? "Pause" : "Play"}
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? "⏸" : "▶"}
          </button>
          <button
            className="control-btn"
            onClick={() => onSeek(totalEvents)}
            title="End"
            aria-label="Go to end"
          >
            ⏭
          </button>
        </div>

        <div className="scrubber-wrapper">
          <input
            type="range"
            min="0"
            max={Math.max(totalEvents, 1)}
            value={Math.min(currentIndex, totalEvents)}
            onChange={handleScrubberChange}
            className="scrubber-slider"
            disabled={totalEvents === 0}
            aria-label="Timeline scrubber"
          />
          <div className="scrubber-labels">
            <span className="scrubber-current">
              {Math.min(currentIndex, totalEvents)}
            </span>
            <span className="scrubber-total">/ {totalEvents}</span>
          </div>
        </div>

        <div className="speed-selector">
          <select
            value={speed}
            onChange={handleSpeedChange}
            className="speed-select"
            aria-label="Playback speed"
          >
            {speeds.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  },
);

PlaybackControls.displayName = "PlaybackControls";
