// EventLog: entries newest first (one time's in the order given), each with its severity's mark and word, its time,
// subject and sentence; the count; filtering by severity and subject through the app's values, with the built-in
// Selects shown for each change callback given; subjects as EntityLinks; the app's time format; the live log; the
// empty and no-match lines; its words through labels; five hundred rows on one timer; and its stylesheet's rules.
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultEventLogLabels, EventLog, type EventLogEntry, eventLogOrder } from "./EventLog";
import css from "./EventLog.css?raw";

const NOW = Date.UTC(2026, 10, 29, 15, 0, 0);

const entries: EventLogEntry[] = [
  { id: "a", time: NOW - 60_000, severity: "info", subject: "first", message: "started" },
  { id: "b", time: NOW - 5_000, severity: "error", subject: "second", message: "stopped: the input is gone" },
  { id: "c", time: new Date(NOW - 30_000), severity: "warning", subject: "first", message: "running late" },
  { id: "d", time: new Date(NOW - 30_000).toISOString(), severity: "note", message: "a note with no subject" },
];

function rows(): HTMLElement[] {
  return within(screen.getByRole("list", { name: "Events" })).getAllByRole("listitem");
}

describe("eventLogOrder", () => {
  it("puts the newest first, keeps one time's entries in the order given, and puts a time it cannot read last", () => {
    const odd: EventLogEntry = { id: "x", time: "never", severity: "info", message: "?" };
    expect(eventLogOrder([odd, ...entries]).map((entry) => entry.id)).toEqual(["b", "c", "d", "a", "x"]);
  });
});

describe("EventLog", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("lists every entry newest first with its mark, severity word, time, subject and sentence", () => {
    render(<EventLog entries={entries} now={NOW} locale="en" />);
    const items = rows();
    expect(items.map((item) => item.textContent)).toEqual([
      "Error: 5 sec. agosecondstopped: the input is gone",
      "Warning: 30 sec. agofirstrunning late",
      "note: 30 sec. agoa note with no subject",
      "Info: 1 min. agofirststarted",
    ]);
    expect(items.map((item) => item.getAttribute("data-severity"))).toEqual(["error", "warning", "other", "info"]);
    expect(items[0]?.querySelector(".pb-event-mark")).toHaveAttribute("aria-hidden", "true");
    expect(items[0]?.querySelector(".pb-event-mark svg")).toHaveClass("pb-error-glyph");
    expect(items[2]?.querySelector(".pb-event-mark svg")).toHaveClass("pb-help-glyph");
    expect(items[0]?.querySelector("time")).toHaveAttribute("datetime", new Date(NOW - 5_000).toISOString());
    expect(screen.getByText("4 events")).toHaveClass("pb-event-count");
  });

  it("filters by the app's severity and subject, and says how many of how many are shown", () => {
    const { rerender } = render(<EventLog entries={entries} severity="warning" now={NOW} />);
    expect(rows()).toHaveLength(1);
    expect(screen.getByText("1 of 4 events")).toBeInTheDocument();
    rerender(<EventLog entries={entries} subject="first" now={NOW} />);
    expect(rows().map((item) => item.querySelector(".pb-event-message")?.textContent)).toEqual([
      "running late",
      "started",
    ]);
    rerender(<EventLog entries={entries} subject="first" severity="error" now={NOW} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("No events match the filters")).toBeInTheDocument();
  });

  it("shows a built-in Select for each filter whose change it is given, and asks for the choice", async () => {
    const onSeverityChange = vi.fn();
    const onSubjectChange = vi.fn();
    render(
      <EventLog
        entries={entries}
        now={NOW}
        severity="warning"
        onSeverityChange={onSeverityChange}
        onSubjectChange={onSubjectChange}
      />,
    );
    const bySeverity = screen.getByRole("combobox", { name: "Severity" });
    expect(
      within(bySeverity)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["All severities", "Error", "Warning", "Info", "note"]);
    expect(bySeverity).toHaveValue("warning");
    const bySubject = screen.getByRole("combobox", { name: "Subject" });
    expect(
      within(bySubject)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["All subjects", "first", "second"]);
    await userEvent.selectOptions(bySeverity, "error");
    expect(onSeverityChange).toHaveBeenCalledWith("error");
    await userEvent.selectOptions(bySubject, "second");
    expect(onSubjectChange).toHaveBeenCalledWith("second");
  });

  it("shows no built-in filter without a change callback, and keeps the app's own controls in the filters slot", () => {
    render(<EventLog entries={entries} now={NOW} filters={<button type="button">Mine</button>} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("button", { name: "Mine" }).parentElement).toHaveClass("pb-event-filters");
  });

  it("draws each subject as an EntityLink when the app takes its press", async () => {
    const onSubject = vi.fn();
    render(<EventLog entries={entries} now={NOW} onSubject={onSubject} />);
    await userEvent.click(screen.getByRole("button", { name: "second" }));
    expect(onSubject).toHaveBeenCalledWith("second", entries[1]);
  });

  it("draws the times in the app's format when given", () => {
    render(<EventLog entries={entries} formatTime={(time) => time.toISOString().slice(11, 19)} />);
    expect(rows()[0]?.querySelector(".pb-event-time")).toHaveTextContent("14:59:55");
  });

  it("says when there are none, and with live keeps an empty log region there from the start", () => {
    const { rerender } = render(<EventLog entries={[]} live />);
    expect(screen.getByText("No events")).toBeInTheDocument();
    const log = screen.getByRole("log");
    expect(log).toHaveAccessibleName("0 events");
    rerender(<EventLog entries={entries.slice(0, 1)} live now={NOW} />);
    expect(screen.getByRole("log")).toBe(log);
    expect(within(log).getAllByRole("listitem")).toHaveLength(1);
  });

  it("takes its words through labels", () => {
    render(
      <EventLog
        entries={entries.slice(0, 2)}
        now={NOW}
        onSeverityChange={() => undefined}
        labels={{ list: "Verlauf", count: (n) => `${String(n)} Einträge`, severity: (s) => `[${s}]` }}
      />,
    );
    expect(screen.getByRole("list", { name: "Verlauf" })).toBeInTheDocument();
    expect(screen.getByText("2 Einträge")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "[error]" })).toBeInTheDocument();
    expect(defaultEventLogLabels.count(1, 1)).toBe("1 event");
  });

  it("draws five hundred rows on one shared timer, and a tick redraws their times", () => {
    const many: EventLogEntry[] = Array.from({ length: 500 }, (_, index) => ({
      id: String(index),
      time: NOW - index * 1_000,
      severity: index % 3 === 0 ? "error" : "info",
      subject: `subject ${String(index % 7)}`,
      message: `entry ${String(index)}`,
    }));
    const started = performance.now();
    render(<EventLog entries={many} locale="en" />);
    expect(performance.now() - started).toBeLessThan(2_000);
    expect(rows()).toHaveLength(500);
    expect(vi.getTimerCount()).toBe(1);
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(rows()[0]?.querySelector("time")).toHaveTextContent("1 sec. ago");
  });

  it("draws no box of its own without maxBlockSize", () => {
    const { container } = render(<EventLog entries={entries} now={NOW} />);
    expect(container.querySelector(".pb-event-scroll")).toBeNull();
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("scrolls its rows in a named box of their own with maxBlockSize, the head above it, newest still first", () => {
    const { container, rerender } = render(<EventLog entries={entries} now={NOW} maxBlockSize={240} live />);
    const box = screen.getByRole("region", { name: "Events" });
    expect(box).toHaveClass("pb-event-scroll");
    expect(box.style.maxBlockSize).toBe("240px");
    expect(within(box).getByRole("log")).toBeInTheDocument();
    expect(box.contains(container.querySelector(".pb-event-count"))).toBe(false);
    expect(rows()[0]).toHaveTextContent("stopped: the input is gone");
    rerender(<EventLog entries={entries} now={NOW} maxBlockSize="20rem" labels={{ list: "History" }} />);
    expect(screen.getByRole("region", { name: "History" }).style.maxBlockSize).toBe("20rem");
    expect(css).toMatch(/\.pb-event-scroll \{[^}]*overflow: auto;/);
    expect(css).toMatch(/\.pb-event-scroll:focus-visible \{[^}]*outline: 2px solid var\(--pb-accent\)/);
  });

  it("keeps the mark on the first line, the severity word for screen readers, and the rules under forced colours", () => {
    expect(css).toMatch(/\.pb-event-severity \{[^}]*clip-path: inset\(50%\);/);
    expect(css).toMatch(/\.pb-event-mark \{[^}]*height: 1\.4em;/);
    expect(css).toMatch(/@media \(forced-colors: active\)[^@]*CanvasText/);
  });
});
