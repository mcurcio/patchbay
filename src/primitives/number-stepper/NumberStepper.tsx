// A number field with steppers (docs/components.md#numberstepper): a TextInput that is a WAI-ARIA spinbutton, between
// a minus and a plus IconButton. The value is the app's; what the person types is a draft of its own until Enter or
// the focus leaving sends it, and one gesture at a time reports its begin, changes, end and cancel, as a Fader's does
// (useRangeGesture).
import { type ChangeEvent, type CSSProperties, type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { AddGlyph, RemoveGlyph } from "../../icons";
import type { FieldControlProps } from "../field";
import { IconButton } from "../icon-button";
import { type RangeGestureCallbacks, roundToPlaces, useRangeGesture } from "../range";
import { TextInput } from "../text-input";
import "./NumberStepper.css";

/** Its own words: the steppers' names. */
export interface NumberStepperLabels {
  /** The minus button's name and tooltip. */
  decrease: string;
  /** The plus button's name and tooltip. */
  increase: string;
}

export const defaultNumberStepperLabels: NumberStepperLabels = { decrease: "Decrease", increase: "Increase" };

export type NumberStepperProps = RangeGestureCallbacks &
  FieldControlProps & {
    /** The value, the app's. */
    value: number;
    /** The least value; none, no least. */
    min?: number;
    /** The greatest value; none, no greatest. */
    max?: number;
    /** What a stepper or an arrow adds or takes away; 1 by default. */
    step?: number;
    /** The places the value is rounded to and shown at; by default the step's places. */
    decimals?: number;
    /** Written after the field, and read after the value. */
    unit?: string;
    /** No focus, no steps; drawn muted. */
    disabled?: boolean;
    /** Focusable and read, never changed. */
    readOnly?: boolean;
    /** Why it is disabled or read-only: its tooltip, and shown under it, named as the field's description. */
    reason?: string;
    /** Its accessible name, when no Field or `aria-labelledby` names it. */
    label?: string;
    "aria-labelledby"?: string;
    /** Words to replace; the rest keep their defaults. */
    labels?: Partial<NumberStepperLabels>;
    className?: string;
    style?: CSSProperties;
  };

/** The places a number is written with: the digits after its point. */
function placesIn(step: number): number {
  const text = String(step);
  const exponent = /e-(\d+)$/.exec(text);
  if (exponent !== null) return Number(exponent[1]);
  const point = text.indexOf(".");
  return point < 0 ? 0 : text.length - point - 1;
}

/** What the person typed as a number: a point or a comma before the decimals; undefined when it is none. */
function parse(text: string): number | undefined {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "" || !/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(trimmed)) return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : undefined;
}

export function NumberStepper({
  value,
  min,
  max,
  step = 1,
  decimals,
  unit,
  disabled = false,
  readOnly = false,
  reason,
  label,
  labels,
  className,
  style,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  "aria-labelledby": labelledBy,
  onBegin,
  onChange,
  onEnd,
  onCancel,
}: NumberStepperProps) {
  const words = { ...defaultNumberStepperLabels, ...labels };
  const places = Math.max(0, Math.floor(decimals ?? placesIn(step)));
  const interactive = !disabled && !readOnly;
  const gesture = useRangeGesture(value, interactive, { onBegin, onChange, onEnd, onCancel });
  const [draft, setDraft] = useState<string | undefined>(undefined);
  const [refused, setRefused] = useState(false);
  const reasonId = useId();
  const reasonShown = reason !== undefined && reason !== "" && (disabled || readOnly);

  const fit = (next: number) => {
    let fitted = roundToPlaces(next, places);
    if (min !== undefined && fitted < min) fitted = min;
    if (max !== undefined && fitted > max) fitted = max;
    return fitted;
  };
  const written = (n: number) => fit(n).toFixed(places);
  const text = draft ?? written(value);
  const unitWords = unit !== undefined && unit !== "" ? ` ${unit}` : "";

  /** The value a step starts from: a draft that is a number, else the value now. */
  const base = () => {
    const typed = draft === undefined ? undefined : parse(draft);
    return typed ?? gesture.current();
  };

  const stepBy = (count: number, by: "pointer" | "keys") => {
    const oneShot = !gesture.held();
    gesture.begin(by);
    gesture.change(fit(base() + count * step));
    setDraft(undefined);
    setRefused(false);
    if (oneShot && by === "pointer") gesture.end();
  };

  /** Sends a draft: true when it was a number (or there was none). */
  const send = () => {
    if (draft === undefined) return true;
    const typed = parse(draft);
    if (typed === undefined) return false;
    gesture.change(fit(typed));
    setDraft(undefined);
    setRefused(false);
    return true;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.defaultPrevented) return;
    if (event.key === "Escape") {
      if (draft === undefined && !gesture.held()) return;
      event.preventDefault();
      event.stopPropagation();
      setDraft(undefined);
      setRefused(false);
      gesture.cancel();
      return;
    }
    if (event.key === "Enter") {
      if (!interactive || (draft === undefined && !gesture.held())) return;
      event.preventDefault();
      if (send()) gesture.end();
      else setRefused(true);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const big = event.shiftKey ? 10 : 1;
    let count: number | undefined;
    let to: number | undefined;
    if (event.key === "ArrowUp") count = big;
    else if (event.key === "ArrowDown") count = -big;
    else if (event.key === "PageUp") count = 10;
    else if (event.key === "PageDown") count = -10;
    else if (event.key === "Home" && min !== undefined) to = min;
    else if (event.key === "End" && max !== undefined) to = max;
    if (count === undefined && to === undefined) return;
    event.preventDefault();
    if (!interactive) return;
    if (count !== undefined) {
      stepBy(count, "keys");
    } else if (to !== undefined) {
      gesture.begin("keys");
      gesture.change(fit(to));
      setDraft(undefined);
      setRefused(false);
    }
  };

  const onType = (event: ChangeEvent<HTMLInputElement>) => {
    if (!interactive) return;
    gesture.begin("keys");
    setDraft(event.target.value);
    setRefused(false);
  };

  const onBlur = () => {
    // A draft that is no number is dropped: only a number is ever sent.
    send();
    setDraft(undefined);
    setRefused(false);
    gesture.end();
  };

  const current = draft === undefined ? value : (parse(draft) ?? value);
  const description = [describedBy, reasonShown ? reasonId : undefined].filter((v) => v !== undefined && v !== "");
  const stepper = (count: number, name: string, glyph: ReactNode, atEnd: boolean) => (
    <IconButton
      label={name}
      tabIndex={-1}
      disabled={!interactive || atEnd}
      className="pb-number-stepper-button"
      // The focus stays where it is (in the field, holding its gesture), so a press steps within that gesture.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onClick={() => {
        stepBy(count, "pointer");
      }}
    >
      {glyph}
    </IconButton>
  );

  return (
    <div
      className={className === undefined ? "pb-number-stepper" : `pb-number-stepper ${className}`}
      data-disabled={disabled ? "" : undefined}
      data-readonly={readOnly ? "" : undefined}
      title={reasonShown ? reason : undefined}
      style={style}
    >
      <div className="pb-number-stepper-row">
        {stepper(-1, words.decrease, <RemoveGlyph />, min !== undefined && current <= min)}
        <TextInput
          id={id}
          className="pb-number-stepper-input"
          role="spinbutton"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={text}
          disabled={disabled}
          readOnly={readOnly}
          aria-label={label}
          aria-labelledby={labelledBy}
          aria-describedby={description.length > 0 ? description.join(" ") : undefined}
          aria-invalid={refused ? true : invalid}
          aria-valuenow={fit(value)}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuetext={`${written(value)}${unitWords}`}
          onChange={onType}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
        />
        {unitWords !== "" && (
          <span className="pb-number-stepper-unit" aria-hidden="true">
            {unit}
          </span>
        )}
        {stepper(1, words.increase, <AddGlyph />, max !== undefined && current >= max)}
      </div>
      {reasonShown && (
        <span id={reasonId} className="pb-number-stepper-reason">
          {reason}
        </span>
      )}
    </div>
  );
}
