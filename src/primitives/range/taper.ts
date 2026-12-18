// A range control's travel and value, pure (docs/components.md#the-taper): a taper maps travel (0 at the min end, 1 at
// the max end) to a value and back, so Fader and Knob move evenly along a curve the value follows; the value is
// rounded to its places and written with its unit, or as the silence word at a silent min.

/** A taper of the app's own: travel to value and back, inverses of each other on the range. */
export interface RangeCurve {
  /** The value at `travel` (0 to 1) on a range from `min` to `max`. */
  valueAt(travel: number, min: number, max: number): number;
  /** The travel (0 to 1) of `value` on a range from `min` to `max`. */
  travelOf(value: number, min: number, max: number): number;
}

/**
 * How travel maps to value: `linear`, `log` (even ratios: only on a range above zero, linear otherwise), `db` (a fader
 * law for a value in decibels, `DB_TAPER_POINTS`), or a curve of the app's own. An open enum: a name it
 * does not know is linear.
 */
export type RangeTaper = "linear" | "log" | "db" | (string & {}) | RangeCurve;

/** What the mapping and the words read of a control: its range, taper, places, unit and whether its min is silence. */
export interface RangeSpec {
  min: number;
  max: number;
  taper?: RangeTaper;
  decimals?: number;
  unit?: string;
  minIsSilence?: boolean;
}

/**
 * The `db` taper's points between its ends, as (travel, value in dB): a fader law, -60 at a tenth of the
 * travel and 0 at three quarters, straight between them. A point at or below the range's min, or above its max, is
 * left out; on a range that ends at a point (a max of 0), the points up to it are stretched over the whole travel.
 */
export const DB_TAPER_POINTS: readonly (readonly [travel: number, db: number])[] = [
  [0.1, -60],
  [0.25, -40],
  [0.45, -20],
  [0.6, -10],
  [0.75, 0],
];

const clamp = (value: number, low: number, high: number) => (value < low ? low : value > high ? high : value);

/** The db curve on a range: its points inside the range, with the ends (0, min) and (1, max). */
function dbCurve(min: number, max: number): (readonly [number, number])[] {
  const kept = DB_TAPER_POINTS.filter(([, db]) => db > min && db <= max);
  const last = kept[kept.length - 1];
  const top = last !== undefined && last[1] === max ? last[0] : 1;
  const inside = kept.filter(([, db]) => db < max).map(([travel, db]) => [travel / top, db] as const);
  return [[0, min], ...inside, [1, max]];
}

/** Straight between the curve's points: the value at `travel` (`from` 0) or the travel of a value (`from` 1). */
function alongCurve(curve: readonly (readonly [number, number])[], at: number, from: 0 | 1): number {
  const to = from === 0 ? 1 : 0;
  for (let i = 1; i < curve.length; ++i) {
    const here = curve[i];
    const before = curve[i - 1];
    if (here === undefined || before === undefined) break;
    if (at <= here[from]) {
      const span = here[from] - before[from];
      return span === 0 ? here[to] : before[to] + ((at - before[from]) / span) * (here[to] - before[to]);
    }
  }
  return curve[curve.length - 1]?.[to] ?? 0;
}

/** Which built-in mapping a spec takes: log only above zero, a name it does not know linear. */
function mapping(spec: RangeSpec): "linear" | "log" | "db" | RangeCurve {
  const { taper, min, max } = spec;
  if (typeof taper === "object") return taper;
  if (taper === "log" && min > 0 && max > min) return "log";
  if (taper === "db") return "db";
  return "linear";
}

/** The value at `travel` (clamped to 0 to 1), on the spec's range and taper, unrounded. */
export function rangeValueAt(spec: RangeSpec, travel: number): number {
  const { min, max } = spec;
  if (!(max > min)) return min;
  const t = clamp(Number.isFinite(travel) ? travel : 0, 0, 1);
  const taper = mapping(spec);
  if (typeof taper === "object") return clamp(taper.valueAt(t, min, max), min, max);
  if (taper === "log") return min * (max / min) ** t;
  if (taper === "db") return alongCurve(dbCurve(min, max), t, 0);
  return min + t * (max - min);
}

/** The travel (0 to 1) of `value` (clamped to the range): `rangeValueAt`'s inverse. */
export function rangeTravelOf(spec: RangeSpec, value: number): number {
  const { min, max } = spec;
  if (!(max > min)) return 0;
  const v = clamp(Number.isFinite(value) ? value : min, min, max);
  const taper = mapping(spec);
  if (typeof taper === "object") return clamp(taper.travelOf(v, min, max), 0, 1);
  if (taper === "log") return Math.log(v / min) / Math.log(max / min);
  if (taper === "db") return alongCurve(dbCurve(min, max), v, 1);
  return (v - min) / (max - min);
}

/** `value` rounded to `decimals` places, half away from zero, and never -0. */
export function roundToPlaces(value: number, decimals: number): number {
  const scale = 10 ** Math.max(0, Math.floor(decimals));
  const rounded = (Math.sign(value) * Math.round(Math.abs(value) * scale)) / scale;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** The places a number is written with: the digits after its point (`decimalPlaces(0.25)` is 2, of `1e-7` 7). */
export function decimalPlaces(value: number): number {
  const text = String(value);
  const exponent = /e-(\d+)$/.exec(text);
  if (exponent !== null) return Number(exponent[1]);
  const point = text.indexOf(".");
  return point < 0 ? 0 : text.length - point - 1;
}

/** The places a spec shows: its `decimals`, 2 by default. */
export function placesOf(spec: Pick<RangeSpec, "decimals">): number {
  return Math.max(0, Math.floor(spec.decimals ?? 2));
}

/** `value` rounded to the spec's places and clamped to its range: what a control sends and shows. */
export function rangeRounded(spec: RangeSpec, value: number): number {
  const rounded = clamp(roundToPlaces(value, placesOf(spec)), spec.min, spec.max);
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * The words a control shows and a screen reader reads for `value`: the number at the spec's places and its unit
 * ("-3.50 dB"), or `silence` and the unit at a silent min ("-∞ dB").
 */
export function rangeValueText(spec: RangeSpec, value: number, silence: string): string {
  const unit = spec.unit !== undefined && spec.unit !== "" ? ` ${spec.unit}` : "";
  if (spec.minIsSilence === true && value <= spec.min) return `${silence}${unit}`;
  return `${rangeRounded(spec, value).toFixed(placesOf(spec))}${unit}`;
}

/** One key's travel: an arrow 1 % (with Shift 0.1 %), Page Up and Page Down 10 %. */
function keyTravel(key: string, shift: boolean): number | undefined {
  const arrow = shift ? 0.001 : 0.01;
  switch (key) {
    case "ArrowUp":
    case "ArrowRight":
      return arrow;
    case "ArrowDown":
    case "ArrowLeft":
      return -arrow;
    case "PageUp":
      return 0.1;
    case "PageDown":
      return -0.1;
    default:
      return undefined;
  }
}

/**
 * The value after a stepping key on a control at `value`: Home the min, End the max, an arrow or Page a step of
 * travel, at least one place's unit so a step never rounds back to where it was; undefined for any other key.
 * `mirrored` swaps the left and right arrows (a horizontal control in right-to-left text).
 */
export function rangeValueAfterKey(
  spec: RangeSpec,
  value: number,
  key: string,
  shift: boolean,
  mirrored = false,
): number | undefined {
  if (key === "Home") return spec.min;
  if (key === "End") return spec.max;
  const flipped = mirrored && key === "ArrowLeft" ? "ArrowRight" : mirrored && key === "ArrowRight" ? "ArrowLeft" : key;
  const step = keyTravel(flipped, shift);
  if (step === undefined) return undefined;
  const now = rangeRounded(spec, value);
  const next = rangeRounded(spec, rangeValueAt(spec, rangeTravelOf(spec, now) + step));
  if (next !== now) return next;
  const unit = 10 ** -placesOf(spec);
  return rangeRounded(spec, now + (step > 0 ? unit : -unit));
}
