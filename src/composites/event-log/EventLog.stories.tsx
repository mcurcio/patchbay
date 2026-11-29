import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { underTouch } from "../../test/touch-rules";
import { Button } from "../../primitives";
import { EventLog, type EventLogEntry, type EventLogProps } from "./EventLog";

/** A fixed now, so the times in these stories do not move. */
const NOW = Date.UTC(2026, 10, 29, 15, 0, 0);

const entries: EventLogEntry[] = [
  { id: "1", time: NOW - 40 * 60_000, severity: "info", subject: "first", message: "Started." },
  { id: "2", time: NOW - 12 * 60_000, severity: "info", subject: "second", message: "Connected to the source." },
  {
    id: "3",
    time: NOW - 3 * 60_000,
    severity: "warning",
    subject: "second",
    message: "Fell behind by 40 ms and caught up; the next late arrival will be dropped rather than waited for.",
  },
  { id: "4", time: NOW - 50_000, severity: "error", subject: "first", message: "Stopped: the input went away." },
  { id: "5", time: NOW - 8_000, severity: "info", subject: "third", message: "Settings saved." },
];

/** The log with its filters held here, as an app holds them. */
function Filtered(props: EventLogProps) {
  const [severity, setSeverity] = useState("");
  const [subject, setSubject] = useState("");
  return (
    <EventLog
      {...props}
      severity={severity}
      onSeverityChange={setSeverity}
      subject={subject}
      onSubjectChange={setSubject}
    />
  );
}

const meta = {
  title: "Composites/EventLog",
  component: EventLog,
  args: { entries, now: NOW, locale: "en" },
  argTypes: { entries: { control: false } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "560px" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof EventLog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Newest first: each entry's severity mark in its tone, its time, its subject and its sentence, under a count. */
export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const items = within(canvas.getByRole("list", { name: "Events" })).getAllByRole("listitem");
    await expect(items.map((item) => item.querySelector(".pb-event-message")?.textContent)).toEqual([
      "Settings saved.",
      "Stopped: the input went away.",
      entries[2]?.message,
      "Connected to the source.",
      "Started.",
    ]);
    await expect(canvas.getByText("5 events")).toBeInTheDocument();
    const mark = items[1]?.querySelector(".pb-severity-mark");
    if (mark === null || mark === undefined) throw new Error("no mark");
    await expect(getComputedStyle(mark).color).toBe(tokenColor(canvasElement, "err"));
    await expect(items[1]).toHaveTextContent(/^Error: 50 sec\. ago/);
  },
};

/** Under the example harbor brand in dark. */
export const DefaultHarborDark: Story = { ...Default, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const DefaultEmberLight: Story = { ...Default, globals: { brand: "ember", theme: "light" } };

/** The built-in filters: a Select for severity and one for subject, the choices held by the app. */
export const WithFilters: Story = {
  render: (args) => <Filtered {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Subject" }), "second");
    await expect(canvas.getByText("2 of 5 events")).toBeInTheDocument();
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Severity" }), "error");
    await expect(canvas.getByText("No events match the filters")).toBeInTheDocument();
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Subject" }), "");
    await expect(canvas.getAllByRole("listitem")).toHaveLength(1);
  },
};

/** Under the example harbor brand in dark, filters and all. */
export const WithFiltersHarborDark: Story = { ...WithFilters, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const WithFiltersEmberLight: Story = { ...WithFilters, globals: { brand: "ember", theme: "light" } };

/** The app's own controls in the filters slot. */
export const AppFilters: Story = {
  args: { filters: <Button size="sm">Clear</Button> },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear" })).toBeInTheDocument();
    await expect(canvas.queryByRole("combobox")).toBeNull();
  },
};

/** Subjects the app can go to: each an EntityLink. */
export const SubjectLinks: Story = {
  args: { onSubject: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "third" }));
    await expect(args.onSubject).toHaveBeenCalledWith("third", entries[4]);
  },
};

/** From the keyboard: Tab reaches each filter, each with the accent's ring. */
export const Keyboard: Story = {
  render: (args) => <Filtered {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const bySeverity = canvas.getByRole("combobox", { name: "Severity" });
    await expect(bySeverity).toHaveFocus();
    await expect(getComputedStyle(bySeverity).outlineStyle).toBe("solid");
    await userEvent.tab();
    await expect(canvas.getByRole("combobox", { name: "Subject" })).toHaveFocus();
  },
};

/** None yet. */
export const Empty: Story = {
  args: { entries: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No events")).toBeInTheDocument();
    await expect(canvas.queryByRole("list")).toBeNull();
  },
};

/** A live log: the rows are a WAI-ARIA log, so a screen reader reads each new entry as it comes. */
export const Live: Story = {
  args: { live: true },
  render: function Render(args) {
    const [shown, setShown] = useState(entries.slice(0, 2));
    return (
      <div style={{ display: "grid", gap: "var(--pb-space-3)" }}>
        <Button
          onClick={() => {
            setShown(entries.slice(0, shown.length + 1));
          }}
        >
          Add one
        </Button>
        <EventLog {...args} entries={shown} />
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const log = canvas.getByRole("log");
    await expect(log).toHaveAccessibleName("2 events");
    await userEvent.click(canvas.getByRole("button", { name: "Add one" }));
    await waitFor(() => expect(within(log).getAllByRole("listitem")).toHaveLength(3));
  },
};

/** Five hundred rows, on the real clock: drawn at once, their times on one shared timer. */
export const FiveHundred: Story = {
  args: {
    now: undefined,
    entries: Array.from({ length: 500 }, (_, index) => ({
      id: String(index),
      time: Date.now() - index * 7_000,
      severity: index % 9 === 0 ? "error" : index % 4 === 0 ? "warning" : "info",
      subject: `subject ${String(index % 12)}`,
      message: `Entry number ${String(index)} said what happened.`,
    })),
  },
  decorators: [
    (Story) => (
      // The app's scroll box: a named region and a tab stop, so the keyboard can scroll it.
      <div role="region" aria-label="Log" tabIndex={0} style={{ maxHeight: "360px", overflow: "auto" }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(500);
  },
};

/**
 * With maxBlockSize the rows scroll in a box of their own under the head, which stays in sight: a region named by the
 * list's word, a tab stop while it overflows (so the keyboard scrolls it), newest first at its top.
 */
export const Scrolled: Story = {
  args: {
    maxBlockSize: 200,
    entries: Array.from({ length: 40 }, (_, index) => ({
      id: String(index),
      time: NOW - index * 7_000,
      severity: index % 9 === 0 ? "error" : index % 4 === 0 ? "warning" : "info",
      subject: `subject ${String(index % 5)}`,
      message: `Entry number ${String(index)} said what happened.`,
    })),
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const box = canvas.getByRole("region", { name: "Events" });
    await expect(box.getBoundingClientRect().height).toBeLessThanOrEqual(200);
    await expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
    await expect(within(box).getAllByRole("listitem")[0]).toHaveTextContent("Entry number 0");
    const count = canvasElement.querySelector(".pb-event-count");
    if (count === null) throw new Error("no count");
    await expect(box.contains(count)).toBe(false);
    await waitFor(() => expect(box).toHaveAttribute("tabindex", "0"));
    await userEvent.tab();
    await expect(box).toHaveFocus();
    await expect(getComputedStyle(box).outlineStyle).toBe("solid");
    box.scrollTop = box.scrollHeight;
    await waitFor(() => expect(box.scrollTop).toBeGreaterThan(0));
  },
};

/** The scrolled log under the example harbor brand in dark. */
export const ScrolledHarborDark: Story = { ...Scrolled, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const ScrolledEmberLight: Story = { ...Scrolled, globals: { brand: "ember", theme: "light" } };

/** On touch the rows' words are 16 px, as the filters' are. */
export const Touch: Story = {
  render: (args) => <Filtered {...args} />,
  play: async ({ canvas }) => {
    await underTouch(async () => {
      await expect(getComputedStyle(canvas.getAllByRole("listitem")[0] ?? document.body).fontSize).toBe("16px");
      await expect(getComputedStyle(canvas.getByRole("combobox", { name: "Severity" })).fontSize).toBe("16px");
    });
  },
};

/** Its words through labels. */
export const Labels: Story = {
  args: {
    labels: { list: "Verlauf", count: (n) => `${String(n)} Einträge`, severity: (s) => (s === "error" ? "Fehler" : s) },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("list", { name: "Verlauf" })).toBeInTheDocument();
    await expect(canvas.getByText("5 Einträge")).toBeInTheDocument();
  },
};

/** In right-to-left text the mark sits at the inline start, on the right. */
export const RightToLeft: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const row = canvas.getAllByRole("listitem")[0];
    const mark = row?.querySelector(".pb-event-mark")?.getBoundingClientRect();
    const message = row?.querySelector(".pb-event-message")?.getBoundingClientRect();
    await expect((mark?.left ?? 0) > (message?.left ?? 0)).toBe(true);
  },
};
