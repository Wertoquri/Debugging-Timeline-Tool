/**
 * Circular buffer for efficient event storage
 * Fixed size, auto-overwrites oldest events
 */
export class CircularBuffer<T> {
  private buffer: (T | null)[];
  private capacity: number;
  private head = 0;
  private tail = 0;
  private size = 0;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.buffer = new Array(capacity).fill(null);
  }

  push(item: T): void {
    this.buffer[this.head] = item;
    this.head = (this.head + 1) % this.capacity;

    if (this.size === this.capacity) {
      this.tail = (this.tail + 1) % this.capacity;
    } else {
      this.size++;
    }
  }

  get(index: number): T | null {
    if (index < 0 || index >= this.size) return null;
    const actualIndex = (this.tail + index) % this.capacity;
    return this.buffer[actualIndex];
  }

  getAll(): T[] {
    const result: T[] = [];
    for (let i = 0; i < this.size; i++) {
      const item = this.get(i);
      if (item !== null) result.push(item);
    }
    return result;
  }

  clear(): void {
    this.buffer.fill(null);
    this.head = 0;
    this.tail = 0;
    this.size = 0;
  }

  getSize(): number {
    return this.size;
  }

  isFull(): boolean {
    return this.size === this.capacity;
  }

  toArray(): T[] {
    return this.buffer.filter((item): item is T => item !== null);
  }
}
