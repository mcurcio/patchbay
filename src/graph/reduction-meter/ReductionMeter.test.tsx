// ReductionMeter on fake timers (performance.now and requestAnimationFrame): the bar and tick on the linear scale,
// no reading, the hold and fall, frames only while something moves, reset, the tooltip, the open orientation, no
// re-renders for a reading, and the stylesheet's rules.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LiveSubscribe } from "../../hooks";
import type { MeterHandle } from "../meter";
import {
  defaultReductionMeterLabels,
  defaultReductionScale,
  defaultReductionTitle,
  ReductionMeter,
  reductionFraction,
} from "./ReductionMeter";
import css from "./ReductionMeter.css?raw";

function source(initial: number | null = null) {
  let value = initial;
  const listeners = new Set<() => void>();
  const subscribe: LiveSubscribe = (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return {
    subscribe,
    read: () => value,
    set(next: number | null) {
      value = next;
      act(() => {
        for (const listener of listeners) listener();
      });
    },
    listeners,
  };
}

const meter = () => screen.getByRole("img");
const level = () => Number(meter().style.getPropertyValue("--pb-reduction-level"));
const tick = () => Number(meter().style.getPropertyValue("--pb-reduction-tick"));
const frame = () => {
  act(() => {
    vi.advanceTimersByTime(16);
  });
};
const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the scale", () => {
  it("places an amount between the full end (0 dB) and max, clamped", () => {
    expect(reductionFraction(0, 24)).toBe(0);
    expect(reductionFraction(6, 24)).toBe(0.25);
    expect(reductionFraction(24, 24)).toBe(1);
    expect(reductionFraction(30, 24)).toBe(1);
    expect(reductionFraction(-3, 24)).toBe(0);
    expect(reductionFraction(Number.NaN, 24)).toBe(0);
    expect(reductionFraction(Infinity, 24)).toBe(1);
  });

  it("draws max within 1 to 120 dB, and the default for not a number", () => {
    expect(reductionFraction(1, 0)).toBe(1);
    expect(reductionFraction(0.5, -10)).toBe(0.5);
    expect(reductionFraction(60, 500)).toBe(0.5);
    expect(reductionFraction(12, Number.NaN)).toBe(0.5);
  });

  it("writes the English tooltip, and no reading for null", () => {
    expect(defaultReductionTitle(4.24)).toBe("reduction 4.2 dB");
    expect(defaultReductionTitle(0)).toBe("reduction 0.0 dB");
    expect(defaultReductionTitle(null)).toBe("no reading");
  });

  it("defaults to 24 dB, a 1.5 s hold and a 20 dB/s fall", () => {
    expect(defaultReductionScale).toEqual({ max: 24, holdMs: 1500, fallDbPerS: 20 });
  });
});

describe("ReductionMeter", () => {
  it("is an image named by labels.name (Reduction by default), and by its label, which wins", () => {
    const hot = source();
    const { rerender } = render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    expect(meter()).toHaveAccessibleName("Reduction");
    expect(defaultReductionMeterLabels.name).toBe("Reduction");
    rerender(<ReductionMeter subscribe={hot.subscribe} read={hot.read} labels={{ name: "Taken" }} />);
    expect(meter()).toHaveAccessibleName("Taken");
    rerender(<ReductionMeter subscribe={hot.subscribe} read={hot.read} labels={{ name: "Taken" }} label="Out" />);
    expect(meter()).toHaveAccessibleName("Out");
  });

  it("draws the amount as the bar and the tick on a 24 dB scale by default", () => {
    const hot = source(6);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    frame();
    expect(level()).toBeCloseTo(0.25);
    expect(tick()).toBeCloseTo(0.25);
    expect(meter()).toHaveAttribute("data-reading", "shown");
    expect(meter()).toHaveAttribute("data-held", "shown");
    hot.set(12);
    frame();
    expect(level()).toBeCloseTo(0.5);
  });

  it("draws on its own max", () => {
    const hot = source(3);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} max={12} />);
    frame();
    expect(level()).toBeCloseTo(0.25);
  });

  it("clamps a reading to 0 … max", () => {
    const hot = source(40);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    frame();
    expect(level()).toBe(1);
    hot.set(-5);
    wait(5000);
    expect(level()).toBe(0);
    expect(tick()).toBe(0);
    expect(meter()).toHaveAttribute("data-held", "hidden");
  });

  it("draws no reading for null and not a number: no bar, no tick, the track alone", () => {
    const hot = source(null);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    expect(meter()).toHaveAttribute("data-reading", "none");
    frame();
    expect(meter()).toHaveAttribute("data-reading", "none");
    expect(meter()).toHaveAttribute("data-held", "hidden");
    hot.set(6);
    frame();
    expect(meter()).toHaveAttribute("data-reading", "shown");
    hot.set(Number.NaN);
    frame();
    expect(meter()).toHaveAttribute("data-reading", "none");
    expect(level()).toBe(0);
  });

  it("forgets the hold when the reading goes, so one that comes back starts afresh", () => {
    const hot = source(18);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    frame();
    hot.set(null);
    hot.set(3);
    frame();
    expect(tick()).toBeCloseTo(3 / 24);
  });

  it("holds the largest amount for 1.5 s, then lets it fall at 20 dB/s until it meets the current reading", () => {
    const hot = source(18);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    frame();
    hot.set(2);
    wait(1400);
    expect(tick()).toBeCloseTo(18 / 24);
    expect(level()).toBeCloseTo(2 / 24);
    // 500 ms past the hold: 10 dB down.
    wait(616);
    expect(tick()).toBeCloseTo(8 / 24, 1);
    // Then it meets 2 dB and rides it.
    wait(2000);
    expect(tick()).toBeCloseTo(2 / 24);
  });

  it("follows its own hold and fall", () => {
    const hot = source(20);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} holdMs={100} fallDbPerS={40} />);
    frame();
    hot.set(0);
    // 100 ms of hold, then 250 ms at 40 dB/s: 10 dB down.
    wait(350);
    expect(tick()).toBeCloseTo(10 / 24, 1);
  });

  it("asks for frames only while something moves", () => {
    const hot = source(6);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    expect(vi.getTimerCount()).toBe(1);
    frame();
    expect(vi.getTimerCount()).toBe(0);
    // Less taken away: the tick holds and falls, so frames run until it meets the new reading (5 dB at 20 dB/s).
    hot.set(1);
    expect(vi.getTimerCount()).toBe(1);
    wait(1500 + 200);
    expect(vi.getTimerCount()).toBe(1);
    wait(100);
    expect(vi.getTimerCount()).toBe(0);
    expect(tick()).toBeCloseTo(1 / 24);
  });

  it("stops at once with no reading", () => {
    const hot = source(12);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    frame();
    hot.set(null);
    frame();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("resets: no reading, the hold forgotten, its frames stopped", () => {
    const hot = source(12);
    const handle = createRef<MeterHandle>();
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} ref={handle} />);
    frame();
    hot.set(1);
    act(() => {
      handle.current?.reset();
    });
    expect(level()).toBe(0);
    expect(tick()).toBe(0);
    expect(meter()).toHaveAttribute("data-reading", "none");
    expect(meter()).toHaveAttribute("data-held", "hidden");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("writes the tooltip on pointer entry and at most every 250 ms while hovered", () => {
    const hot = source(4);
    const title = vi.fn((db: number | null) => (db === null ? "none" : db.toFixed(0)));
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} labels={{ title }} />);
    frame();
    expect(meter()).not.toHaveAttribute("title");
    fireEvent.pointerEnter(meter());
    expect(meter()).toHaveAttribute("title", "4");
    hot.set(6);
    frame();
    expect(meter()).toHaveAttribute("title", "4");
    hot.set(7);
    wait(250);
    expect(meter()).toHaveAttribute("title", "7");
    hot.set(null);
    wait(250);
    expect(meter()).toHaveAttribute("title", "none");
    fireEvent.pointerLeave(meter());
    title.mockClear();
    hot.set(9);
    wait(500);
    expect(title).not.toHaveBeenCalled();
  });

  it("uses the English tooltip by default", () => {
    const hot = source(4.2);
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    fireEvent.pointerEnter(meter());
    expect(meter().title).toBe("reduction 4.2 dB");
  });

  it("is horizontal by default, and draws an orientation it does not know as horizontal", () => {
    const hot = source();
    const { rerender } = render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    expect(meter()).toHaveAttribute("data-orientation", "horizontal");
    rerender(<ReductionMeter subscribe={hot.subscribe} read={hot.read} orientation="diagonal" />);
    expect(meter()).toHaveAttribute("data-orientation", "diagonal");
    const keyed = [...css.matchAll(/data-orientation="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(keyed)).toEqual(new Set(["vertical"]));
  });

  it("hangs from the inline end with logical properties alone, so right-to-left mirrors it", () => {
    expect(css).toMatch(/\.pb-reduction-bar \{[^}]*inset-inline-end: 0;/);
    expect(css).toMatch(
      /\.pb-reduction-tick \{[^}]*inset-inline-end: calc\(var\(--pb-reduction-tick\) \* \(100% - 2px\)\);/,
    );
    expect(css).not.toMatch(/\b(left|right|top|bottom):/);
  });

  it("never re-renders for a reading", () => {
    const hot = source(0);
    const renders = vi.fn();
    render(
      <Profiler id="reduction" onRender={renders}>
        <ReductionMeter subscribe={hot.subscribe} read={hot.read} />
      </Profiler>,
    );
    const before = renders.mock.calls.length;
    for (let i = 1; i <= 50; i++) {
      hot.set(i % 2 === 0 ? i / 4 : null);
      frame();
    }
    expect(renders.mock.calls.length).toBe(before);
  });

  it("keeps its painted reading through a re-render, and redraws on a new max", () => {
    const hot = source(6);
    const { rerender } = render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} className="mine" />);
    frame();
    rerender(<ReductionMeter subscribe={hot.subscribe} read={hot.read} className="other" />);
    expect(meter()).toHaveClass("pb-reduction-meter", "other");
    expect(level()).toBeCloseTo(0.25);
    rerender(<ReductionMeter subscribe={hot.subscribe} read={hot.read} max={12} />);
    frame();
    expect(level()).toBeCloseTo(0.5);
  });

  it("unsubscribes and cancels its frame on unmount", () => {
    const hot = source(6);
    const { unmount } = render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} />);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(hot.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("passes native props through", () => {
    const hot = source();
    render(<ReductionMeter subscribe={hot.subscribe} read={hot.read} data-testid="r" id="r-1" />);
    expect(screen.getByTestId("r")).toHaveAttribute("id", "r-1");
  });
});

describe("ReductionMeter's stylesheet", () => {
  it("animates nothing, so the reading moves the same under reduced motion", () => {
    expect(css).not.toMatch(/\b(animation|transition)\s*:/);
  });

  it("keeps the bar, the tick and the track visible under forced colours", () => {
    const forced = /@media \(forced-colors: active\)\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    expect(forced).toMatch(/\.pb-reduction-bar[\s\S]*?background: Highlight/);
    expect(forced).toMatch(/\.pb-reduction-tick[\s\S]*?background: CanvasText/);
    expect(forced).toMatch(/\.pb-reduction-track[\s\S]*?outline: 1px solid CanvasText/);
  });

  it("draws in the meter tokens, on Meter's track", () => {
    for (const token of ["--pb-meter-reduction", "--pb-meter-peak", "--pb-sunken"]) {
      expect(css).toContain(`var(${token})`);
    }
  });
});
