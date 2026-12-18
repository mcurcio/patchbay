// A frame strip (docs/components.md#framestrip): one output's values over a span of time, as a row of cells along a
// time axis, one cell a frame, from `start` at the inline start to `end` at the inline end. A frame is a colour (a CSS
// colour string, the app's data), drawn as itself; a number, drawn in the accent at its intensity between `min` and
// `max`; or no value (null, or a number that is not one), the track alone. The axis says the two ends' times, a
// caption may follow, and a strip with no frames, or one the app says is unavailable, says why in words instead.
import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";
import "./FrameStrip.css";

/** One frame: a CSS colour string, a number (an intensity), or null for no value. */
export type FrameStripFrame = string | number | null;

/** The strip's own words, each replaceable. */
export interface FrameStripLabels {
  /** The strip's name, when no `label` is given: "Frames". */
  name: string;
  /** A time on the axis and in a frame's tooltip, in the app's unit: the number, at most three decimals. */
  time: (time: number) => string;
  /** A number frame's value in its tooltip: at most two decimals. */
  value: (value: number) => string;
  /** A frame with no value, in its tooltip: "no value". */
  noValue: string;
  /** A frame's tooltip: "<time>: <value>". */
  frame: (time: string, value: string) => string;
  /** What a screen reader reads after the name: "<count> frames from <start> to <end>". */
  summary: (count: number, start: string, end: string) => string;
  /** The line shown when there are no frames and no `reason`: "No frames". */
  empty: string;
}

const timeFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 });
const valueFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

export const defaultFrameStripLabels: FrameStripLabels = {
  name: "Frames",
  time: (time) => timeFormat.format(time),
  value: (value) => valueFormat.format(value),
  noValue: "no value",
  frame: (time, value) => `${time}: ${value}`,
  summary: (count, start, end) => `${String(count)} ${count === 1 ? "frame" : "frames"} from ${start} to ${end}`,
  empty: "No frames",
};

export type FrameStripProps = Omit<ComponentPropsWithRef<"figure">, "children"> & {
  /** The frames, oldest first, evenly spaced from `start` to `end`. */
  frames: readonly FrameStripFrame[];
  /** The time the first frame begins at, in the app's unit. */
  start: number;
  /** The time the last frame ends at, in the app's unit. */
  end: number;
  /** The intensity a number frame is empty at: 0 by default. */
  min?: number;
  /** The intensity a number frame is full at: 1 by default. */
  max?: number;
  /** Shown under the axis: what the strip shows. */
  caption?: ReactNode;
  /** Why there are no frames to show (the output is not running, the history was not kept): given, the strip is
   * unavailable and shows this in place of its frames. */
  reason?: string;
  /** Its accessible name (the figure's): what it shows, the app's words, winning over `labels.name`. */
  label?: string;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<FrameStripLabels>;
};

/** Where a number lies between `min` and `max`, 0 to 1, clamped; a span of nothing is full at or past `max`. */
export function frameStripLevel(value: number, min = 0, max = 1): number {
  if (!(max > min)) return value >= max ? 1 : 0;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/** A frame's kind, the cell's `data-kind`: a colour, a level, or none. */
function kindOf(frame: FrameStripFrame): "color" | "level" | "none" {
  if (typeof frame === "string") return frame.trim() === "" ? "none" : "color";
  if (typeof frame === "number") return Number.isFinite(frame) ? "level" : "none";
  return "none";
}

export function FrameStrip({
  frames,
  start,
  end,
  min = 0,
  max = 1,
  caption,
  reason,
  label,
  labels,
  className,
  ...rest
}: FrameStripProps) {
  const words = { ...defaultFrameStripLabels, ...labels };
  const name = label ?? words.name;
  const from = words.time(start);
  const to = words.time(end);
  const unavailable = reason !== undefined && reason !== "";
  const empty = !unavailable && frames.length === 0;
  const step = frames.length > 0 ? (end - start) / frames.length : 0;
  const status = unavailable ? "unavailable" : empty ? "empty" : "frames";

  return (
    <figure
      {...rest}
      aria-label={name}
      className={className === undefined ? "pb-frame-strip" : `pb-frame-strip ${className}`}
      data-status={status}
    >
      {status === "frames" ? (
        <div className="pb-frame-strip-cells" role="img" aria-label={words.summary(frames.length, from, to)}>
          {frames.map((frame, index) => {
            const kind = kindOf(frame);
            const time = words.time(start + step * index);
            let style: CSSProperties | undefined;
            let value = words.noValue;
            if (kind === "color" && typeof frame === "string") {
              style = { "--pb-frame-color": frame } as CSSProperties;
              value = frame;
            } else if (kind === "level" && typeof frame === "number") {
              style = { "--pb-frame-level": frameStripLevel(frame, min, max) } as CSSProperties;
              value = words.value(frame);
            }
            return (
              <span
                // The frames are a fixed series in time: a frame's place is its identity.
                key={index}
                className="pb-frame-strip-cell"
                data-kind={kind}
                style={style}
                title={words.frame(time, value)}
              />
            );
          })}
        </div>
      ) : (
        <p className="pb-frame-strip-cells pb-frame-strip-reason">{unavailable ? reason : words.empty}</p>
      )}
      <div className="pb-frame-strip-axis" aria-hidden="true">
        <span>{from}</span>
        <span>{to}</span>
      </div>
      {caption !== undefined && <figcaption className="pb-frame-strip-caption">{caption}</figcaption>}
    </figure>
  );
}
