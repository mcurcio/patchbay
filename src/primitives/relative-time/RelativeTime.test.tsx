// RelativeTime: the words for a time before and after now and for a duration, in the largest whole unit; the absolute
// time in datetime and title; the text following the clock on timers shared by every instance, and none with `now`;
// its words through labels and locale; and a time it cannot read.
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultRelativeTimeLabels, RelativeTime, relativeTimeParts } from "./RelativeTime";
import css from "./RelativeTime.css?raw";

const NOW = Date.UTC(2026, 10, 29, 15, 4, 5);

describe("relativeTimeParts", () => {
  it("says a span in its largest whole unit, truncated toward zero", () => {
    expect(relativeTimeParts(0)).toEqual({ value: 0, unit: "second" });
    expect(relativeTimeParts(-400)).toEqual({ value: 0, unit: "second" });
    expect(relativeTimeParts(-59_999)).toEqual({ value: -59, unit: "second" });
    expect(relativeTimeParts(-90_000)).toEqual({ value: -1, unit: "minute" });
    expect(relativeTimeParts(5 * 3_600_000 + 1)).toEqual({ value: 5, unit: "hour" });
    expect(relativeTimeParts(-3 * 86_400_000)).toEqual({ value: -3, unit: "day" });
  });
});

describe("RelativeTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("says a past time as ago and a coming one as in, in a <time> holding the absolute time", () => {
    const { container, rerender } = render(<RelativeTime time={NOW - 3 * 60_000} locale="en" />);
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("3 minutes ago");
    expect(time).toHaveClass("pb-relative-time");
    expect(time).toHaveAttribute("datetime", new Date(NOW - 3 * 60_000).toISOString());
    expect(time).toHaveAttribute(
      "title",
      new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "medium" }).format(NOW - 3 * 60_000),
    );
    rerender(<RelativeTime time={new Date(NOW + 5_000)} locale="en" />);
    expect(time).toHaveTextContent("in 5 seconds");
    rerender(<RelativeTime time={new Date(NOW).toISOString()} locale="en" />);
    expect(time).toHaveTextContent("now");
  });

  it("says how long since the time in the for mode", () => {
    const { container } = render(<RelativeTime time={NOW - 2 * 3_600_000} mode="for" locale="en" />);
    expect(container.querySelector("time")).toHaveTextContent("for 2 hours");
  });

  it("narrows the unit with unitDisplay", () => {
    const { container } = render(<RelativeTime time={NOW - 3 * 60_000} mode="for" locale="en" unitDisplay="short" />);
    expect(container.querySelector("time")).toHaveTextContent("for 3 min");
  });

  it("follows the clock every second under an hour, then every minute", () => {
    const { container } = render(<RelativeTime time={NOW - 58_000} locale="en" />);
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("58 seconds ago");
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(time).toHaveTextContent("59 seconds ago");
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(time).toHaveTextContent("1 minute ago");
    expect(vi.getTimerCount()).toBe(1);
  });

  it("shares one timer among every time that ticks at the same period, and stops it with the last", () => {
    const times = Array.from({ length: 500 }, (_, index) => NOW - index * 1_000);
    const { unmount } = render(
      <ol>
        {times.map((at) => (
          <li key={at}>
            <RelativeTime time={at} locale="en" />
          </li>
        ))}
      </ol>,
    );
    expect(vi.getTimerCount()).toBe(1);
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(screen.getAllByText("1 second ago")).toHaveLength(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("runs no timer when the app gives now", () => {
    const { container, rerender } = render(<RelativeTime time={NOW} now={NOW + 10_000} locale="en" />);
    expect(container.querySelector("time")).toHaveTextContent("10 seconds ago");
    expect(vi.getTimerCount()).toBe(0);
    rerender(<RelativeTime time={NOW} now={NOW + 20_000} locale="en" />);
    expect(container.querySelector("time")).toHaveTextContent("20 seconds ago");
  });

  it("takes its words through labels and its locale", () => {
    const { container, rerender } = render(
      <RelativeTime
        time={NOW - 120_000}
        labels={{ ago: (value, unit) => `${String(-value)} ${unit}s back`, absolute: () => "then" }}
      />,
    );
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("2 minutes back");
    expect(time).toHaveAttribute("title", "then");
    rerender(<RelativeTime time={NOW - 120_000} locale="de" />);
    expect(time).toHaveTextContent("vor 2 Minuten");
    expect(defaultRelativeTimeLabels.since(3, "minute", { locale: "en", unitDisplay: "long" })).toBe("for 3 minutes");
  });

  it("keeps a title the app gives, passes native props through, and draws nothing for a time it cannot read", () => {
    const { container, rerender } = render(<RelativeTime time={NOW} title="mine" id="t" className="extra" />);
    const time = container.querySelector("time");
    expect(time).toHaveAttribute("title", "mine");
    expect(time).toHaveAttribute("id", "t");
    expect(time).toHaveClass("pb-relative-time", "extra");
    rerender(<RelativeTime time="not a time" />);
    expect(time).toHaveTextContent("");
    expect(time).not.toHaveAttribute("datetime");
  });

  it("sets its digits at one width on one line", () => {
    expect(css).toMatch(/font-variant-numeric: tabular-nums;/);
    expect(css).toMatch(/white-space: nowrap;/);
  });
});
