// A bar of an amount taken away, in dB (docs/graph.md#reductionmeter): it hangs from its full end, 0 dB taken away,
// and grows toward the other end as more is taken. It is painted through refs as Meter is and never re-renders through
// React for a reading: useLiveValue hands each new reading to paint(), which sets CSS variables and data attributes on
// the element, and requestAnimationFrame runs only while something moves (a held tick that will fall, a tooltip not
// yet caught up). Times come from performance.now(), a monotonic clock.
import {
  type ComponentPropsWithoutRef,
  type Ref,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useState,
} from "react";
import { type LiveSubscribe, useLiveValue } from "../../hooks";
import { formatMeterDb, type MeterHandle, type MeterOrientation, meterTitleEveryMs } from "../meter";
import "./ReductionMeter.css";

/** Writes the tooltip from the current amount taken away in dB, or `null` for no reading. */
export type ReductionTitle = (db: number | null) => string;

export type ReductionMeterProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "title" | "role"> & {
  /** Adds a listener that means a new reading is ready to read; returns what removes it. */
  subscribe: LiveSubscribe;
  /** The amount taken away in dB (0 and up), or `null` for no reading. Drawn clamped to 0 … `max`; not a number is no reading. */
  read: () => number | null;
  /** dB at the bar's far end, 1 to 120 (a value outside is drawn at the nearer bound). 24 by default. */
  max?: number;
  /** `horizontal` (the default: hangs from the inline end) or `vertical` (hangs from the top). */
  orientation?: MeterOrientation;
  /** How long the tick holds the largest amount, in ms. 1500 by default, as `Meter`'s peak. */
  holdMs?: number;
  /** How fast the tick then falls toward the current reading, in dB a second. 20 by default. */
  fallDbPerS?: number;
  /** The accessible name: what is taken away ("Output reduction"). Without it, `labels.name`; the numbers are never announced. */
  label?: string;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<ReductionMeterLabels>;
  /** `reset()`, for when the source closes: no reading, and the hold forgotten. */
  ref?: Ref<MeterHandle>;
};

/** The scale's defaults, each a prop. */
export const defaultReductionScale = {
  max: 24,
  holdMs: 1500,
  fallDbPerS: 20,
} as const;

/** The bounds `max` is drawn within, in dB. */
export const reductionMaxRange = [1, 120] as const;

/** `max` as drawn: within 1 … 120 dB, and the default for a value that is not a number. */
function drawnMax(max: number): number {
  if (Number.isNaN(max)) return defaultReductionScale.max;
  return Math.min(reductionMaxRange[1], Math.max(reductionMaxRange[0], max));
}

/** Where an amount taken away in dB sits on a bar from its full end (0) to `max` (1), clamped; `max` as drawn. */
export function reductionFraction(db: number, max: number): number {
  if (Number.isNaN(db)) return 0;
  return Math.min(1, Math.max(0, db / drawnMax(max)));
}

/** The English tooltip: "reduction 4.2 dB" (one decimal, as `formatMeterDb`), and "no reading" for `null`. */
export const defaultReductionTitle: ReductionTitle = (db) =>
  db === null ? "no reading" : `reduction ${formatMeterDb(db)} dB`;

/** The meter's own words, each replaceable. */
export interface ReductionMeterLabels {
  /** The accessible name when the app gives no `label`: "Reduction". */
  name: string;
  /** Writes the tooltip from the reading: `defaultReductionTitle`, "reduction 4.2 dB" or "no reading". */
  title: ReductionTitle;
}

export const defaultReductionMeterLabels: ReductionMeterLabels = {
  name: "Reduction",
  title: defaultReductionTitle,
};

type Scale = Required<Pick<ReductionMeterProps, "max" | "holdMs" | "fallDbPerS">> & Pick<ReductionMeterLabels, "title">;

type Reading = {
  /** The current amount in dB, clamped to 0 … max, or null for no reading. */
  db: number | null;
  /** The tick's amount when it was last set, and when; it holds, then falls from there. */
  heldDb: number;
  heldAt: number;
};

const none = (): Reading => ({ db: null, heldDb: 0, heldAt: -Infinity });

/** One mounted meter's moving parts outside React: the reading, the held tick, the frame loop and the tooltip. */
function createPainter(initial: Scale) {
  let element: HTMLElement | null = null;
  let scale = initial;
  let reading = none();
  let frame: number | undefined;
  let hovered = false;
  let titledAt = -Infinity;
  /** A reading came since the tooltip was last written. */
  let stale = false;

  /** The tick's amount at `now`: the held largest, then falling at the set rate, never below the current reading. */
  const tickAt = (now: number) => {
    if (reading.db === null) return 0;
    const falling = Math.max(0, now - reading.heldAt - scale.holdMs);
    const fallen = falling === 0 ? reading.heldDb : reading.heldDb - (Math.max(0, scale.fallDbPerS) * falling) / 1000;
    return Math.max(reading.db, fallen);
  };

  const writeTitle = (now: number) => {
    if (element === null) return;
    element.title = scale.title(reading.db);
    titledAt = now;
    stale = false;
  };

  /** Draws the reading at `now`; says whether anything will still move. */
  const paint = (now: number) => {
    if (element === null) return false;
    const tick = tickAt(now);
    const max = drawnMax(scale.max);
    element.style.setProperty("--pb-reduction-level", String(reductionFraction(reading.db ?? 0, max)));
    element.style.setProperty("--pb-reduction-tick", String(reductionFraction(tick, max)));
    element.dataset["reading"] = reading.db === null ? "none" : "shown";
    element.dataset["held"] = reading.db !== null && tick > 0 ? "shown" : "hidden";
    if (hovered && now - titledAt >= meterTitleEveryMs) writeTitle(now);
    // Still moving while the tick is above the current reading (held, or falling); and, while hovered, until the
    // tooltip has caught up with the last reading.
    return (reading.db !== null && tick > reading.db) || (hovered && stale);
  };

  const run = () => {
    frame = undefined;
    if (paint(performance.now())) frame = requestAnimationFrame(run);
  };

  const wake = () => {
    if (frame === undefined && element !== null) frame = requestAnimationFrame(run);
  };

  const stop = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  };

  return {
    attach(next: HTMLElement | null) {
      element = next;
      if (next === null) stop();
      else wake();
    },
    setScale(next: Scale) {
      const moved = next.max !== scale.max || next.holdMs !== scale.holdMs || next.fallDbPerS !== scale.fallDbPerS;
      scale = next;
      if (moved) wake();
    },
    take: (value: number | null) => {
      const now = performance.now();
      if (value === null || Number.isNaN(value)) {
        // No reading: the bar and the tick go, and the hold is forgotten, so a reading that comes back starts afresh.
        reading = none();
      } else {
        const db = Math.min(drawnMax(scale.max), Math.max(0, value));
        const tick = tickAt(now);
        reading.db = db;
        if (db >= tick) {
          reading.heldDb = db;
          reading.heldAt = now;
        }
      }
      stale = true;
      wake();
    },
    reset: () => {
      reading = none();
      stop();
      const now = performance.now();
      paint(now);
      if (hovered) writeTitle(now);
    },
    hover(on: boolean) {
      hovered = on;
      if (on) writeTitle(performance.now());
    },
  };
}

/** Draws an amount taken away in dB, hanging from its full end; render it where a `Meter` would go. */
export function ReductionMeter({
  subscribe,
  read,
  max = defaultReductionScale.max,
  orientation = "horizontal",
  holdMs = defaultReductionScale.holdMs,
  fallDbPerS = defaultReductionScale.fallDbPerS,
  label,
  labels,
  ref,
  className,
  onPointerEnter,
  onPointerLeave,
  ...rest
}: ReductionMeterProps) {
  const { name, title } = { ...defaultReductionMeterLabels, ...labels };
  const [painter] = useState(() => createPainter({ max, holdMs, fallDbPerS, title }));
  // Every render hands the painter the scale and words; a new scale redraws the reading on it.
  useLayoutEffect(() => {
    painter.setScale({ max, holdMs, fallDbPerS, title });
  });
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      painter.attach(element);
    },
    [painter],
  );
  useLiveValue(subscribe, read, painter.take);
  useImperativeHandle(ref, () => ({ reset: painter.reset }), [painter]);

  return (
    <div
      {...rest}
      ref={attach}
      className={className === undefined ? "pb-reduction-meter" : `pb-reduction-meter ${className}`}
      role="img"
      aria-label={label ?? name}
      data-orientation={orientation}
      data-reading="none"
      data-held="hidden"
      onPointerEnter={(event) => {
        painter.hover(true);
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        painter.hover(false);
        onPointerLeave?.(event);
      }}
    >
      <span className="pb-reduction-track" aria-hidden="true">
        <span className="pb-reduction-bar" />
        <span className="pb-reduction-tick" />
      </span>
      <span className="pb-reduction-spacer" aria-hidden="true" />
    </div>
  );
}
