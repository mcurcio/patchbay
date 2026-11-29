// A linear slider (docs/components.md#fader): a track filled from its min end to a thumb, and the value's words beside
// it, over a visually hidden native range input that takes the focus, the keys and a screen reader's adjustments. The
// value is the app's; one gesture at a time reports its begin, changes, end and cancel (useRangeGesture).
import { type CSSProperties, useRef } from "react";
import type { FieldControlProps } from "../field";
import { type RangeControlProps, useRangeControl } from "../range";
import "../range/RangeInput.css";
import "./Fader.css";

/** Its own words: the word a silent min is shown as. */
export interface FaderLabels {
  /** A silent min's word, before the unit ("-∞ dB"). */
  silence: string;
}

export const defaultFaderLabels: FaderLabels = { silence: "-∞" };

/** horizontal (the default: min at the inline start) or vertical (min at the bottom); others are horizontal. */
export type FaderOrientation = "horizontal" | "vertical" | (string & {});

export type FaderProps = RangeControlProps &
  FieldControlProps & {
    /** Its accessible name, when no Field or `aria-labelledby` names it. */
    label?: string;
    "aria-labelledby"?: string;
    /** horizontal (the default) or vertical. */
    orientation?: FaderOrientation;
    /** Whether the value's words are shown beside the track; true by default (a screen reader reads them either way). */
    showValue?: boolean;
    /** Words to replace; the rest keep their defaults. */
    labels?: Partial<FaderLabels>;
    className?: string;
    style?: CSSProperties;
  };

export function Fader({
  label,
  orientation = "horizontal",
  showValue = true,
  labels,
  className,
  style,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  "aria-labelledby": labelledBy,
  ...range
}: FaderProps) {
  const words = { ...defaultFaderLabels, ...labels };
  const vertical = orientation === "vertical";
  const track = useRef<HTMLDivElement>(null);
  const { travel, text, inputProps, surfaceProps, reasonId, reasonShown } = useRangeControl(range, {
    drag: "track",
    track,
    vertical,
    silence: words.silence,
    describedBy,
  });

  return (
    <div
      className={className === undefined ? "pb-fader" : `pb-fader ${className}`}
      data-orientation={vertical ? "vertical" : "horizontal"}
      data-disabled={range.disabled === true ? "" : undefined}
      data-readonly={range.readOnly === true ? "" : undefined}
      title={reasonShown ? range.reason : undefined}
      style={{ ...style, "--pb-range-travel": travel } as CSSProperties}
    >
      <div className="pb-fader-body">
        <input
          {...inputProps}
          id={id}
          className="pb-range-input"
          aria-label={label}
          aria-labelledby={labelledBy}
          aria-invalid={invalid}
        />
        <div className="pb-fader-surface" aria-hidden="true" {...surfaceProps}>
          <div ref={track} className="pb-fader-track">
            <div className="pb-fader-fill" />
            <div className="pb-fader-thumb" />
          </div>
        </div>
      </div>
      {showValue && (
        <span className="pb-fader-value" aria-hidden="true">
          {text}
        </span>
      )}
      {reasonShown && (
        <span id={reasonId} className="pb-fader-reason">
          {range.reason}
        </span>
      )}
    </div>
  );
}
