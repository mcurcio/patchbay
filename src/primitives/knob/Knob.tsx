// A rotary control (docs/components.md#knob): its name, a dial whose arc sweeps 270 degrees from the min at the lower
// left to the max at the lower right, and the value's words, over a visually hidden native range input that takes the
// focus, the keys and a screen reader's adjustments. A vertical drag turns it (up is more, Shift is finer). The value
// is the app's; one gesture at a time reports its begin, changes, end and cancel (useRangeGesture).
import type { CSSProperties } from "react";
import { type RangeControlProps, useRangeControl } from "../range";
import "../range/RangeInput.css";
import "./Knob.css";

/** Its own words: the word a silent min is shown as. */
export interface KnobLabels {
  /** A silent min's word, before the unit ("-∞ dB"). */
  silence: string;
}

export const defaultKnobLabels: KnobLabels = { silence: "-∞" };

export type KnobProps = RangeControlProps & {
  /** Its name: shown above the dial (unless `labelHidden`) and its accessible name. */
  label: string;
  /** The name kept for screen readers only, as when the row around it says it. */
  labelHidden?: boolean;
  /** Whether the value's words are shown under the dial; true by default (a screen reader reads them either way). */
  showValue?: boolean;
  /** Ids of more description for the input (a Field's hint). */
  "aria-describedby"?: string;
  id?: string;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<KnobLabels>;
  className?: string;
  style?: CSSProperties;
};

export function Knob({
  label,
  labelHidden = false,
  showValue = true,
  labels,
  className,
  style,
  id,
  "aria-describedby": describedBy,
  ...range
}: KnobProps) {
  const words = { ...defaultKnobLabels, ...labels };
  const { travel, text, inputProps, surfaceProps, reasonId, reasonShown } = useRangeControl(range, {
    drag: "vertical",
    silence: words.silence,
    describedBy,
  });

  return (
    <div
      className={className === undefined ? "pb-knob" : `pb-knob ${className}`}
      data-disabled={range.disabled === true ? "" : undefined}
      data-readonly={range.readOnly === true ? "" : undefined}
      title={reasonShown ? `${label}: ${range.reason ?? ""}` : `${label} ${text}`}
      style={{ ...style, "--pb-range-travel": travel } as CSSProperties}
    >
      {!labelHidden && (
        <span className="pb-knob-label" aria-hidden="true">
          {label}
        </span>
      )}
      <div className="pb-knob-body" {...surfaceProps}>
        <input {...inputProps} id={id} className="pb-range-input" aria-label={label} />
        <div className="pb-knob-dial" aria-hidden="true" />
      </div>
      {showValue && (
        <span className="pb-knob-value" aria-hidden="true">
          {text}
        </span>
      )}
      {reasonShown && (
        <span id={reasonId} className="pb-knob-reason">
          {range.reason}
        </span>
      )}
    </div>
  );
}
