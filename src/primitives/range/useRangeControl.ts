// What Fader and Knob share (docs/components.md#range-gestures): a visually hidden native range input that takes the
// focus, the keys and a screen reader's adjustments, over a drawn surface that takes the pointer, both turned into one
// gesture (useRangeGesture) on the value's taper. The input's own scale is travel, 0 to 1000; its words
// (aria-valuetext) are the value's.
import {
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useId,
  useRef,
} from "react";
import {
  type RangeSpec,
  type RangeTaper,
  rangeRounded,
  rangeTravelOf,
  rangeValueAfterKey,
  rangeValueAt,
  rangeValueText,
} from "./taper";
import { type RangeGestureCallbacks, useRangeGesture } from "./useRangeGesture";

/** The props a range control (Fader, Knob) takes for its value, its range and its gesture. */
export interface RangeControlProps extends RangeGestureCallbacks {
  /** The value, the app's: the control shows it and asks for changes through the callbacks. */
  value: number;
  /** The range's ends; 0 and 1 by default. */
  min?: number;
  max?: number;
  /** How travel maps to value: `linear` (the default), `log`, `db`, or a curve of the app's own. */
  taper?: RangeTaper;
  /** The places the value is rounded to, sent and shown at; 2 by default. */
  decimals?: number;
  /** The unit written after the value ("dB", "Hz"). */
  unit?: string;
  /** The min end is silence, shown as `labels.silence` ("-∞") rather than its number. */
  minIsSilence?: boolean;
  /** What a double-click, Delete or Backspace resets the value to; none, no reset. */
  resetValue?: number;
  /** Not usable: no focus, no keys, no pointer; drawn muted. */
  disabled?: boolean;
  /** Focusable and read, but not changed: no keys or pointer change it. */
  readOnly?: boolean;
  /** Why it is disabled or read-only: its tooltip, and a description a screen reader reads. */
  reason?: string;
}

/** The input's own scale: travel in thousandths. */
export const RANGE_INPUT_SCALE = 1000;

/** A knob's whole travel in a vertical drag, in px; with Shift, ten times finer. */
export const KNOB_DRAG_PX = 200;

/** How a control's pointer moves it: to where it is along a track, or by a vertical drag (a knob). */
export type RangeDrag = "track" | "vertical";

interface Options {
  drag: RangeDrag;
  /** For `track`: the track's element and orientation. */
  track?: RefObject<HTMLElement | null>;
  vertical?: boolean;
  silence: string;
  describedBy?: string | undefined;
}

function isRtl(element: Element | null): boolean {
  return element !== null && getComputedStyle(element).direction === "rtl";
}

/** The spec, the shown travel and words, and the handlers and attributes of a range control's input and surface. */
export function useRangeControl(props: RangeControlProps, options: Options) {
  const {
    value,
    min = 0,
    max = 1,
    taper,
    decimals,
    unit,
    minIsSilence,
    resetValue,
    disabled = false,
    readOnly = false,
    reason,
  } = props;
  const spec: RangeSpec = { min, max, taper, decimals, unit, minIsSilence };
  const interactive = !disabled && !readOnly;
  const gesture = useRangeGesture(value, interactive, props);
  const input = useRef<HTMLInputElement | null>(null);
  const captured = useRef<{ element: Element; pointerId: number } | null>(null);
  const knobDrag = useRef<{ y: number; travel: number } | null>(null);
  const reasonId = useId();

  const travel = rangeTravelOf(spec, value);
  const text = rangeValueText(spec, value, options.silence);
  const reasonShown = reason !== undefined && reason !== "" && (disabled || readOnly);

  const move = (next: number) => {
    gesture.change(rangeRounded(spec, next));
  };

  const travelAtPointer = (event: PointerEvent): number | undefined => {
    const track = options.track?.current;
    if (track === null || track === undefined) return undefined;
    const box = track.getBoundingClientRect();
    if (options.vertical === true) return box.height > 0 ? (box.bottom - event.clientY) / box.height : undefined;
    if (!(box.width > 0)) return undefined;
    const t = (event.clientX - box.left) / box.width;
    return isRtl(track) ? 1 - t : t;
  };

  const release = () => {
    const held = captured.current;
    captured.current = null;
    knobDrag.current = null;
    // jsdom and old engines lack pointer capture; the control works without it, only less well off its surface.
    if (held !== null && typeof held.element.hasPointerCapture === "function") {
      if (held.element.hasPointerCapture(held.pointerId)) held.element.releasePointerCapture(held.pointerId);
    }
  };

  const reset = (by: "pointer" | "keys") => {
    if (resetValue === undefined) return false;
    gesture.begin(by);
    move(resetValue);
    return true;
  };

  const surfaceProps = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (!interactive || event.button !== 0) return;
      event.preventDefault();
      input.current?.focus({ preventScroll: true });
      if (typeof event.currentTarget.setPointerCapture === "function") {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      captured.current = { element: event.currentTarget, pointerId: event.pointerId };
      gesture.begin("pointer");
      if (options.drag === "vertical") {
        knobDrag.current = { y: event.clientY, travel: rangeTravelOf(spec, gesture.current()) };
        return;
      }
      const t = travelAtPointer(event);
      if (t !== undefined) move(rangeValueAt(spec, t));
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (captured.current?.pointerId !== event.pointerId || !gesture.held()) return;
      if (options.drag === "vertical") {
        const start = knobDrag.current;
        if (start === null) return;
        const moved = start.travel + (start.y - event.clientY) / (event.shiftKey ? KNOB_DRAG_PX * 10 : KNOB_DRAG_PX);
        knobDrag.current = { y: event.clientY, travel: Math.min(1, Math.max(0, moved)) };
        move(rangeValueAt(spec, knobDrag.current.travel));
        return;
      }
      const t = travelAtPointer(event);
      if (t !== undefined) move(rangeValueAt(spec, t));
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (captured.current?.pointerId !== event.pointerId) return;
      release();
      gesture.endIf("pointer");
    },
    onPointerCancel: (event: PointerEvent<HTMLElement>) => {
      if (captured.current?.pointerId !== event.pointerId) return;
      release();
      gesture.endIf("pointer");
    },
    onLostPointerCapture: (event: PointerEvent<HTMLElement>) => {
      if (captured.current?.pointerId !== event.pointerId) return;
      captured.current = null;
      knobDrag.current = null;
      gesture.endIf("pointer");
    },
    onDoubleClick: (event: MouseEvent<HTMLElement>) => {
      if (!interactive) return;
      event.preventDefault();
      if (reset("pointer")) gesture.end();
    },
  };

  const describedBy = [options.describedBy, reasonShown ? reasonId : undefined].filter(
    (id) => id !== undefined && id !== "",
  );

  const inputProps = {
    ref: input,
    type: "range" as const,
    min: 0,
    max: RANGE_INPUT_SCALE,
    step: 1,
    value: Math.round(travel * RANGE_INPUT_SCALE),
    disabled,
    "aria-readonly": readOnly || undefined,
    "aria-valuetext": text,
    "aria-describedby": describedBy.length > 0 ? describedBy.join(" ") : undefined,
    "aria-orientation": options.vertical === true ? ("vertical" as const) : undefined,
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.nativeEvent.isComposing || event.defaultPrevented) return;
      if (event.key === "Escape") {
        if (gesture.cancel()) {
          release();
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const mirrored = options.drag === "track" && options.vertical !== true && isRtl(event.currentTarget);
      const next = rangeValueAfterKey(spec, gesture.current(), event.key, event.shiftKey, mirrored);
      const resetKey = event.key === "Delete" || event.key === "Backspace";
      if (next === undefined && !resetKey && event.key !== "Enter") return;
      if (event.key === "Enter") {
        if (!gesture.held()) return;
        event.preventDefault();
        gesture.end();
        return;
      }
      if (resetKey && resetValue === undefined) return;
      // Handled here, so nothing behind it (the canvas, the app's shortcuts) takes the same press.
      event.preventDefault();
      if (!interactive) return;
      if (resetKey) reset("keys");
      else if (next !== undefined) {
        gesture.begin("keys");
        move(next);
      }
    },
    // A screen reader's adjustment (a swipe) is no key the control saw: a step as the arrows' are.
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      if (!interactive) return;
      const t = Number(event.target.value) / RANGE_INPUT_SCALE;
      if (!Number.isFinite(t)) return;
      gesture.begin("keys");
      move(rangeValueAt(spec, t));
    },
    onBlur: () => {
      release();
      gesture.end();
    },
  };

  return { spec, travel, text, inputProps, surfaceProps, reasonId, reasonShown, interactive };
}
