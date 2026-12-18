import { describe, expect, it } from "vitest";
import {
  DB_TAPER_POINTS,
  decimalPlaces,
  rangeRounded,
  rangeTravelOf,
  rangeValueAfterKey,
  rangeValueAt,
  rangeValueText,
  roundToPlaces,
  type RangeCurve,
  type RangeSpec,
} from "./taper";

const linear: RangeSpec = { min: 0, max: 10 };
const log: RangeSpec = { min: 20, max: 20000, taper: "log", decimals: 0 };
const db: RangeSpec = { min: -80, max: 12, taper: "db", decimals: 1, unit: "dB", minIsSilence: true };

describe("the tapers", () => {
  it("maps linear travel evenly, clamped", () => {
    expect(rangeValueAt(linear, 0.25)).toBe(2.5);
    expect(rangeTravelOf(linear, 7.5)).toBe(0.75);
    expect(rangeValueAt(linear, 2)).toBe(10);
    expect(rangeTravelOf(linear, -3)).toBe(0);
  });

  it("maps log travel by even ratios", () => {
    expect(rangeValueAt(log, 0.5)).toBeCloseTo(632.46, 1);
    expect(rangeTravelOf(log, 200)).toBeCloseTo(1 / 3, 6);
  });

  it("is linear for log on a range that touches zero", () => {
    expect(rangeValueAt({ min: 0, max: 10, taper: "log" }, 0.5)).toBe(5);
  });

  it("puts the db points where the law says, and its ends at the ends", () => {
    for (const [travel, value] of DB_TAPER_POINTS) expect(rangeValueAt(db, travel)).toBeCloseTo(value, 9);
    expect(rangeValueAt(db, 0)).toBe(-80);
    expect(rangeValueAt(db, 1)).toBe(12);
    expect(rangeValueAt(db, 0.875)).toBeCloseTo(6, 9);
  });

  it("stretches the db points over a range that ends at one", () => {
    const toZero: RangeSpec = { min: -60, max: 0, taper: "db" };
    expect(rangeValueAt(toZero, 1)).toBe(0);
    expect(rangeTravelOf(toZero, -10)).toBeCloseTo(0.8, 9);
  });

  it("round-trips value and travel on every taper", () => {
    for (const spec of [linear, log, db]) {
      for (const travel of [0, 0.05, 0.2, 0.33, 0.5, 0.7, 0.9, 1]) {
        expect(rangeTravelOf(spec, rangeValueAt(spec, travel))).toBeCloseTo(travel, 9);
      }
    }
  });

  it("takes a curve of the app's own, clamped to the range", () => {
    const square: RangeCurve = {
      valueAt: (t, min, max) => min + t * t * (max - min),
      travelOf: (v, min, max) => Math.sqrt((v - min) / (max - min)),
    };
    const spec: RangeSpec = { min: 0, max: 100, taper: square };
    expect(rangeValueAt(spec, 0.5)).toBe(25);
    expect(rangeTravelOf(spec, 25)).toBe(0.5);
  });

  it("is linear for a taper name it does not know", () => {
    expect(rangeValueAt({ min: 0, max: 10, taper: "s-curve" }, 0.5)).toBe(5);
  });

  it("is the min on an empty range", () => {
    expect(rangeValueAt({ min: 3, max: 3 }, 0.5)).toBe(3);
    expect(rangeTravelOf({ min: 3, max: 3 }, 3)).toBe(0);
  });
});

describe("the words", () => {
  it("rounds half away from zero, never to -0", () => {
    expect(roundToPlaces(2.345, 2)).toBe(2.35);
    expect(roundToPlaces(-2.345, 2)).toBe(-2.35);
    expect(Object.is(roundToPlaces(-0.001, 2), 0)).toBe(true);
    expect(rangeRounded(linear, 12.3456)).toBe(10);
  });

  it("counts the places a number is written with", () => {
    expect(decimalPlaces(1)).toBe(0);
    expect(decimalPlaces(0.1)).toBe(1);
    expect(decimalPlaces(1.25)).toBe(2);
    expect(decimalPlaces(1e-7)).toBe(7);
  });

  it("writes the value at its places with its unit, and silence at a silent min", () => {
    expect(rangeValueText(db, -3.456, "-∞")).toBe("-3.5 dB");
    expect(rangeValueText(db, -80, "-∞")).toBe("-∞ dB");
    expect(rangeValueText({ min: 0, max: 1 }, 0.5, "-∞")).toBe("0.50");
    expect(rangeValueText({ ...db, minIsSilence: false }, -80, "-∞")).toBe("-80.0 dB");
  });
});

describe("the keys", () => {
  it("steps 1 % of travel by an arrow, 0.1 % with Shift, 10 % by a page", () => {
    expect(rangeValueAfterKey(linear, 5, "ArrowUp", false)).toBe(5.1);
    expect(rangeValueAfterKey(linear, 5, "ArrowLeft", false)).toBe(4.9);
    expect(rangeValueAfterKey(linear, 5, "ArrowRight", true)).toBe(5.01);
    expect(rangeValueAfterKey(linear, 5, "PageDown", false)).toBe(4);
  });

  it("goes to the ends by Home and End", () => {
    expect(rangeValueAfterKey(db, 0, "Home", false)).toBe(-80);
    expect(rangeValueAfterKey(db, 0, "End", false)).toBe(12);
  });

  it("swaps the left and right arrows when mirrored", () => {
    expect(rangeValueAfterKey(linear, 5, "ArrowLeft", false, true)).toBe(5.1);
    expect(rangeValueAfterKey(linear, 5, "ArrowUp", false, true)).toBe(5.1);
  });

  it("moves at least one place's unit, so a step never rounds back", () => {
    expect(rangeValueAfterKey({ min: 0, max: 10, decimals: 0 }, 5, "ArrowUp", false)).toBe(6);
    expect(rangeValueAfterKey({ min: 0, max: 10, decimals: 0 }, 10, "ArrowUp", false)).toBe(10);
  });

  it("knows no other key", () => {
    expect(rangeValueAfterKey(linear, 5, "a", false)).toBeUndefined();
  });
});
