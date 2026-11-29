// The one gesture a range control holds at a time (docs/components.md#range-gestures): begun by a pointer's press or
// the first stepping key, changed as it moves, ended when the pointer lets go, the focus leaves or Enter is pressed,
// and cancelled by Escape (or the browser taking the pointer over), which hands the app the value it began at. Fader, Knob and NumberStepper share it.
import { useCallback, useEffect, useMemo, useRef } from "react";

/** A gesture's callbacks: each is given the value it is about. */
export interface RangeGestureCallbacks {
  /** A gesture began (a press, the first key): the value it begins at. */
  onBegin?: (value: number) => void;
  /** The value moved to `value`, already rounded and clamped; called only when it differs from the last. */
  onChange?: (value: number) => void;
  /** The gesture ended (released, the focus left, Enter): the value it ends at. */
  onEnd?: (value: number) => void;
  /** Escape, or the browser taking the pointer over, cancelled the gesture: the value it began at, which the app shows again. */
  onCancel?: (startValue: number) => void;
}

/** What began a gesture: a pointer ends it on its release, keys when the focus leaves or Enter is pressed. */
export type RangeGestureBy = "pointer" | "keys";

interface Held {
  start: number;
  last: number;
  by: RangeGestureBy;
}

export interface RangeGesture {
  /** Whether a gesture is held. */
  held(): boolean;
  /** The value now: the held gesture's last, else the app's. */
  current(): number;
  /** Begins a gesture at the app's value, unless one is held (a pointer taking over keys' gesture takes it on). */
  begin(by: RangeGestureBy): void;
  /** Moves the held gesture to `value` (the caller rounds it); nothing without one. */
  change(value: number): void;
  /** Ends the held gesture at its last value. */
  end(): void;
  /** Ends a gesture begun by `by` alone. */
  endIf(by: RangeGestureBy): void;
  /** Cancels the held gesture: true when there was one. */
  cancel(): boolean;
}

/**
 * Holds a control's one gesture. `value` is the app's; `enabled` false (disabled or read-only) ends a held gesture,
 * as does unmounting, so a gesture is never left open.
 */
export function useRangeGesture(value: number, enabled: boolean, callbacks: RangeGestureCallbacks): RangeGesture {
  const held = useRef<Held | null>(null);
  const latest = useRef({ value, callbacks });
  useEffect(() => {
    latest.current = { value, callbacks };
  });

  const end = useCallback(() => {
    const gesture = held.current;
    if (gesture === null) return;
    held.current = null;
    latest.current.callbacks.onEnd?.(gesture.last);
  }, []);

  useEffect(() => {
    if (!enabled) end();
  }, [enabled, end]);
  useEffect(() => end, [end]);

  const begin = useCallback((by: RangeGestureBy) => {
    const gesture = held.current;
    if (gesture !== null) {
      gesture.by = by;
      return;
    }
    const start = latest.current.value;
    held.current = { start, last: start, by };
    latest.current.callbacks.onBegin?.(start);
  }, []);

  const change = useCallback((next: number) => {
    const gesture = held.current;
    if (gesture === null || next === gesture.last || Number.isNaN(next)) return;
    gesture.last = next;
    latest.current.callbacks.onChange?.(next);
  }, []);

  const endIf = useCallback(
    (by: RangeGestureBy) => {
      if (held.current?.by === by) end();
    },
    [end],
  );

  const cancel = useCallback(() => {
    const gesture = held.current;
    if (gesture === null) return false;
    held.current = null;
    latest.current.callbacks.onCancel?.(gesture.start);
    return true;
  }, []);

  const current = useCallback(() => held.current?.last ?? latest.current.value, []);
  const isHeld = useCallback(() => held.current !== null, []);

  return useMemo(
    () => ({ held: isHeld, current, begin, change, end, endIf, cancel }),
    [isHeld, current, begin, change, end, endIf, cancel],
  );
}
