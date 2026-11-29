// A time said relative to now (docs/components.md#text-and-facts, RelativeTime): "3 minutes ago", "in 5 seconds", or,
// as a duration, "for 3 minutes", in a native <time> whose datetime is the absolute time and whose title says it in
// full. The text follows the clock on its own: every second while the time is under an hour away, every minute after,
// on timers shared by every RelativeTime (clock.ts). An app that ticks its own clock passes `now`, and none runs. Its
// words come through labels, Intl's by default. Every native <time> prop passes through, ref included.
import { type ComponentPropsWithRef, useEffect, useState } from "react";
import { onTick } from "./clock";
import "./RelativeTime.css";

/** How the time is said: `ago` (the default: "3 minutes ago", "in 5 seconds") or `for` (since then: "for 3 minutes"). */
export type RelativeTimeMode = "ago" | "for" | (string & {});

/** A unit's width in the words: Intl's `long` (the default: "3 minutes"), `short` ("3 min") or `narrow` ("3m"). */
export type RelativeTimeUnitDisplay = "long" | "short" | "narrow";

/** The unit a time is said in: the largest whole one, seconds under a minute up to days. */
export type RelativeTimeUnit = "second" | "minute" | "hour" | "day";

/** What a label is told besides the value: the locale (the browser's when not given) and the unit's width. */
export type RelativeTimeWordsOptions = { locale?: string; unitDisplay: RelativeTimeUnitDisplay };

/** The time's own words, each replaceable. */
export interface RelativeTimeLabels {
  /**
   * The time from now, signed (negative in the past), in whole `unit`s: Intl.RelativeTimeFormat's words with
   * `numeric: "auto"` ("3 minutes ago", "in 5 seconds", "now", "yesterday").
   */
  ago: (value: number, unit: RelativeTimeUnit, options: RelativeTimeWordsOptions) => string;
  /** How long since the time (never negative), in whole `unit`s: "for " and Intl.NumberFormat's unit ("for 3 minutes"). */
  since: (value: number, unit: RelativeTimeUnit, options: RelativeTimeWordsOptions) => string;
  /** The absolute time, in the title: Intl.DateTimeFormat's medium date and time ("Nov 29, 2026, 3:04:05 PM"). */
  absolute: (time: Date, options: RelativeTimeWordsOptions) => string;
}

export const defaultRelativeTimeLabels: RelativeTimeLabels = {
  ago: (value, unit, { locale, unitDisplay }) =>
    new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: unitDisplay }).format(value, unit),
  since: (value, unit, { locale, unitDisplay }) =>
    `for ${new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay }).format(value)}`,
  absolute: (time, { locale }) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "medium" }).format(time),
};

export type RelativeTimeProps = Omit<ComponentPropsWithRef<"time">, "children" | "dateTime"> & {
  /** The time: a `Date`, ms since the epoch, or a string `Date` parses (an ISO 8601 time). */
  time: Date | number | string;
  /** `ago` (the default) or `for`; one it does not know is said as `ago`. */
  mode?: RelativeTimeMode;
  /** Now, in ms since the epoch, when the app ticks the clock itself; given, no timer runs. */
  now?: number;
  /** The words' locale, a BCP 47 tag; the browser's by default. */
  locale?: string;
  /** The unit's width in the words; `long` by default. */
  unitDisplay?: RelativeTimeUnitDisplay;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<RelativeTimeLabels>;
};

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The largest whole unit of a span in ms, and how many of it, truncated toward zero; the sign is the span's. */
export function relativeTimeParts(ms: number): { value: number; unit: RelativeTimeUnit } {
  const size = Math.abs(ms);
  const [unit, per]: [RelativeTimeUnit, number] =
    size < MINUTE ? ["second", SECOND] : size < HOUR ? ["minute", MINUTE] : size < DAY ? ["hour", HOUR] : ["day", DAY];
  const value = Math.trunc(ms / per);
  // -0 says "0 seconds ago" in some locales and "in 0 seconds" in others; 0 is "now" in both.
  return { value: value === 0 ? 0 : value, unit };
}

/** How often a text this far from now changes: every second under an hour, every minute after. */
function periodFor(ms: number): number {
  return Math.abs(ms) < HOUR ? SECOND : MINUTE;
}

/** Says a time relative to now, in a <time> that holds the absolute time. */
export function RelativeTime({
  time,
  mode = "ago",
  now,
  locale,
  unitDisplay = "long",
  labels,
  className,
  title,
  ...rest
}: RelativeTimeProps) {
  const words = { ...defaultRelativeTimeLabels, ...labels };
  const date = time instanceof Date ? time : new Date(time);
  const at = date.getTime();
  const [clock, setClock] = useState(() => Date.now());
  const current = now ?? clock;
  const span = at - current;
  const period = periodFor(span);
  useEffect(() => {
    if (now !== undefined) return;
    // The clock may have moved while no timer ran (before the first effect, or across a change of period), so it is
    // read again once the timer is set.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setClock(Date.now());
    return onTick(period, () => {
      setClock(Date.now());
    });
  }, [now, period]);

  const valid = Number.isFinite(at);
  const options: RelativeTimeWordsOptions = { locale, unitDisplay };
  let text = "";
  if (valid) {
    if (mode === "for") {
      const { value, unit } = relativeTimeParts(Math.max(0, current - at));
      text = words.since(value, unit, options);
    } else {
      const { value, unit } = relativeTimeParts(span);
      text = words.ago(value, unit, options);
    }
  }
  return (
    <time
      {...rest}
      className={className === undefined ? "pb-relative-time" : `pb-relative-time ${className}`}
      dateTime={valid ? date.toISOString() : undefined}
      title={title ?? (valid ? words.absolute(date, options) : undefined)}
    >
      {text}
    </time>
  );
}
