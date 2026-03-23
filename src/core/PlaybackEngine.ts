import { DebugEvent, PlaybackOptions, PlaybackState } from "./types";
import { EventRecorder } from "./EventRecorder";

export class PlaybackEngine {
  private recorder: EventRecorder;
  private isPlaying = false;
  private currentIndex = 0;
  private speed = 1;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private onEventCallback?: (event: DebugEvent) => void;
  private onCompleteCallback?: () => void;

  constructor(recorder: EventRecorder) {
    this.recorder = recorder;
  }

  play(options: PlaybackOptions = {}): void {
    if (this.isPlaying) return;

    const { speed = 1, onEvent, onComplete } = options;
    this.speed = speed;
    this.onEventCallback = onEvent;
    this.onCompleteCallback = onComplete;
    this.isPlaying = true;

    this.processNextEvent();
  }

  private processNextEvent(): void {
    const events = this.recorder.getEvents();

    if (this.currentIndex >= events.length) {
      this.stop();
      this.onCompleteCallback?.();
      return;
    }

    const event = events[this.currentIndex];
    this.onEventCallback?.(event);
    this.currentIndex++;

    const delay = this.calculateDelay(events);

    if (delay > 0 && this.isPlaying) {
      this.timer = setTimeout(() => this.processNextEvent(), delay);
    } else if (this.isPlaying) {
      this.processNextEvent();
    }
  }

  private calculateDelay(events: DebugEvent[]): number {
    if (this.currentIndex >= events.length) return 0;

    const currentEvent = events[this.currentIndex - 1];
    const nextEvent = events[this.currentIndex];

    if (!currentEvent || !nextEvent) return 500 / this.speed;

    const naturalDelay = nextEvent.timestamp - currentEvent.timestamp;
    const cappedDelay = Math.min(naturalDelay, 2000);

    return Math.max(cappedDelay / this.speed, 50);
  }

  pause(): void {
    this.isPlaying = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  stop(): void {
    this.pause();
    this.currentIndex = 0;
  }

  seek(index: number): void {
    const events = this.recorder.getEvents();
    this.currentIndex = Math.max(0, Math.min(index, events.length));

    if (this.isPlaying) {
      this.pause();
      this.play({
        speed: this.speed,
        onEvent: this.onEventCallback,
        onComplete: this.onCompleteCallback,
      });
    }
  }

  seekToTimestamp(timestamp: number): void {
    const events = this.recorder.getEvents();
    const index = events.findIndex((e) => e.timestamp >= timestamp);
    this.seek(index >= 0 ? index : events.length);
  }

  setSpeed(speed: number): void {
    this.speed = Math.max(0.25, Math.min(speed, 4));

    if (this.isPlaying) {
      this.pause();
      this.play({
        speed: this.speed,
        onEvent: this.onEventCallback,
        onComplete: this.onCompleteCallback,
      });
    }
  }

  getState(): PlaybackState {
    const events = this.recorder.getEvents();
    return {
      isPlaying: this.isPlaying,
      currentIndex: this.currentIndex,
      totalEvents: events.length,
      speed: this.speed,
    };
  }

  getCurrentEvent(): DebugEvent | null {
    return this.recorder.getEventAt(this.currentIndex - 1);
  }

  isComplete(): boolean {
    const events = this.recorder.getEvents();
    return this.currentIndex >= events.length && !this.isPlaying;
  }
}
