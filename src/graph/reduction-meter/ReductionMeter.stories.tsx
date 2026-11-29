import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { expect, waitFor } from "storybook/test";
import { type LiveSubscribe, useLiveValue } from "../../hooks";
import { Button } from "../../primitives";
import { formatMeterDb, Meter, type MeterHandle } from "../meter";
import { ReductionMeter } from "./ReductionMeter";

/** A reading that stays put, for the stories that check what is drawn. */
function steady(db: number | null) {
  const subscribe: LiveSubscribe = () => () => undefined;
  return { subscribe, read: () => db };
}

/** A moving reading, 30 values a second while anything listens: bursts of up to `top` dB that ease off. */
function bursts(top = 12, periodMs = 2500) {
  let value: number | null = 0;
  const listeners = new Set<() => void>();
  let timer: number | undefined;
  const subscribe: LiveSubscribe = (listener) => {
    listeners.add(listener);
    if (timer === undefined) {
      const start = performance.now();
      timer = window.setInterval(() => {
        const phase = ((performance.now() - start) % periodMs) / periodMs;
        value = top * Math.max(0, 1 - phase * 3) * (0.9 + 0.1 * Math.random());
        for (const each of listeners) each();
      }, 33);
    }
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };
  };
  return { subscribe, read: (): number | null => value };
}

const box = { width: "180px", padding: "var(--pb-space-3)", background: "var(--pb-raised)" };

const meta = {
  title: "Graph/ReductionMeter",
  component: ReductionMeter,
  args: { ...steady(6), label: "Reduction" },
  argTypes: {
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    subscribe: { control: false },
    read: { control: false },
    labels: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={box}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ReductionMeter>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The track and its parts' boxes, measured in the browser. */
function parts(root: HTMLElement) {
  const track = root.querySelector(".pb-reduction-track");
  const bar = root.querySelector(".pb-reduction-bar");
  const tick = root.querySelector(".pb-reduction-tick");
  if (track === null || bar === null || tick === null) throw new Error("no reduction meter parts");
  return {
    track: track.getBoundingClientRect(),
    bar: bar.getBoundingClientRect(),
    tick: tick.getBoundingClientRect(),
  };
}

/** A steady 6 dB taken away of 24: a quarter of the bar, hanging from its full end, the tick at its far edge. */
export const Steady: Story = {
  play: async ({ canvas, canvasElement }) => {
    const meter = canvas.getByRole("img", { name: "Reduction" });
    await waitFor(() => expect(meter).toHaveAttribute("data-reading", "shown"));
    const { track, bar, tick } = parts(canvasElement);
    await expect(bar.right).toBeCloseTo(track.right, 0);
    await expect(bar.width / track.width).toBeCloseTo(0.25, 1);
    // The 2 px tick sits on the bar's far edge, kept inside the track at either end.
    await expect(Math.abs(tick.left - bar.left)).toBeLessThanOrEqual(2);
  },
};

/** A reading that moves: the tick holds the largest amount, then falls. */
export const Moving: Story = { args: { ...bursts() } };

/** No reading: the track alone, its edge dashed, no bar and no tick. */
export const NoReading: Story = {
  args: { ...steady(null) },
  play: async ({ canvas, canvasElement }) => {
    const meter = canvas.getByRole("img");
    await expect(meter).toHaveAttribute("data-reading", "none");
    const track = canvasElement.querySelector(".pb-reduction-track");
    if (track === null) throw new Error("no track");
    await expect(getComputedStyle(track).outlineStyle).toBe("dashed");
    await expect(meter).toHaveAttribute("data-held", "hidden");
  },
};

/** Nothing taken away: an empty bar on a solid track, which is not the same as no reading. */
export const NothingTaken: Story = {
  args: { ...steady(0) },
  play: async ({ canvas, canvasElement }) => {
    const meter = canvas.getByRole("img");
    await waitFor(() => expect(meter).toHaveAttribute("data-reading", "shown"));
    const track = canvasElement.querySelector(".pb-reduction-track");
    if (track === null) throw new Error("no track");
    await expect(getComputedStyle(track).outlineStyle).toBe("none");
    await expect(meter).toHaveAttribute("data-held", "hidden");
  },
};

/** More than max: drawn full. */
export const Full: Story = {
  args: { ...steady(40) },
  play: async ({ canvas }) => {
    const meter = canvas.getByRole("img");
    await waitFor(() => expect(meter.style.getPropertyValue("--pb-reduction-level")).toBe("1"));
  },
};

/** Its own scale: 12 dB at the far end, a shorter hold and a faster fall. */
export const OwnScale: Story = {
  args: { ...bursts(9, 2000), max: 12, holdMs: 500, fallDbPerS: 40 },
};

/** Vertical: 6 px wide, filling its container's height, hanging from the top. */
export const Vertical: Story = {
  args: { ...steady(12), orientation: "vertical" },
  decorators: [
    (Story) => (
      <div style={{ height: "120px", display: "flex" }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvas.getByRole("img")).toHaveAttribute("data-reading", "shown"));
    const { track, bar } = parts(canvasElement);
    await expect(bar.top).toBeCloseTo(track.top, 0);
    await expect(bar.height / track.height).toBeCloseTo(0.5, 1);
  },
};

/** Right-to-left text: it hangs from the inline end, the left, and grows toward the right. */
export const RightToLeft: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvas.getByRole("img")).toHaveAttribute("data-reading", "shown"));
    const { track, bar } = parts(canvasElement);
    await expect(bar.left).toBeCloseTo(track.left, 0);
    await expect(bar.width / track.width).toBeCloseTo(0.25, 1);
  },
};

/** Under a Meter, its track lines up with the Meter's: the same thickness, the same ends. */
export const UnderAMeter: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--pb-space-3)" }}>
      <Meter subscribe={() => () => undefined} read={() => [0.5, 0.25] as const} label="Level" />
      <ReductionMeter {...steady(6)} label="Reduction" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const level = canvasElement.querySelector(".pb-meter-track")?.getBoundingClientRect();
    const reduction = canvasElement.querySelector(".pb-reduction-track")?.getBoundingClientRect();
    if (level === undefined || reduction === undefined) throw new Error("no tracks");
    await expect({ left: reduction.left, right: reduction.right, height: reduction.height }).toEqual({
      left: level.left,
      right: level.right,
      height: level.height,
    });
  },
};

/** An orientation it does not know is drawn horizontal. */
export const UnknownOrientation: Story = { args: { orientation: "diagonal" } };

/** Its words are the app's, through `labels`: the default name and the tooltip. A `label` wins over `labels.name`. */
export const Labels: Story = {
  args: {
    label: undefined,
    labels: {
      name: "Amount taken",
      title: (db) => (db === null ? "Nothing to show" : `${db.toFixed(0)} dB taken`),
    },
  },
  play: async ({ canvas, userEvent }) => {
    const meter = canvas.getByRole("img");
    await expect(meter).toHaveAccessibleName("Amount taken");
    await userEvent.hover(meter);
    await expect(meter).toHaveAttribute("title", "6 dB taken");
  },
};

/** The number in words, as an app's inspector writes it beside the meter: read through useLiveValue, never state. */
function NumbersDemo({ source }: { source: { subscribe: LiveSubscribe; read: () => number | null } }) {
  const words = useRef<HTMLSpanElement>(null);
  useLiveValue(source.subscribe, source.read, (db) => {
    if (words.current !== null) words.current.textContent = db === null ? "No reading" : `${formatMeterDb(db)} dB`;
  });
  return (
    <div style={box}>
      <ReductionMeter {...source} label="Reduction" />
      <p style={{ margin: "var(--pb-space-2) 0 0", fontSize: "var(--pb-text-sm)" }}>
        <span ref={words} data-testid="numbers" />
      </p>
    </div>
  );
}

export const NumbersInWords: Story = {
  render: () => <NumbersDemo source={steady(4.2)} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("numbers")).toHaveTextContent("4.2 dB");
  },
};

/** reset(): when the source closes, no reading, and the hold forgotten. */
function ResetDemo() {
  const meter = useRef<MeterHandle>(null);
  const [source, setSource] = useState(() => bursts(18, 1500));
  return (
    <div style={{ display: "grid", gap: "var(--pb-space-3)" }}>
      <ReductionMeter ref={meter} {...source} label="Output reduction" />
      <Button
        onClick={() => {
          setSource(steady(null));
          meter.current?.reset();
        }}
      >
        Close the source
      </Button>
    </div>
  );
}

export const Reset: Story = {
  render: () => <ResetDemo />,
  play: async ({ canvas, userEvent }) => {
    const meter = canvas.getByRole("img", { name: "Output reduction" });
    await userEvent.click(canvas.getByRole("button", { name: "Close the source" }));
    await expect(meter).toHaveAttribute("data-reading", "none");
    await expect(meter).toHaveAttribute("data-held", "hidden");
    await expect(meter.style.getPropertyValue("--pb-reduction-level")).toBe("0");
  },
};

/** A small, a large and a full amount, nothing taken, no reading and a vertical pair, under each brand and theme. */
export const All: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--pb-space-3)" }}>
      <ReductionMeter {...steady(2)} label="Small" />
      <ReductionMeter {...steady(14)} label="Large" />
      <ReductionMeter {...steady(30)} label="Full" />
      <ReductionMeter {...steady(0)} label="Nothing taken" />
      <ReductionMeter {...steady(null)} label="No reading" />
      <div style={{ display: "flex", gap: "var(--pb-space-2)", height: "64px" }}>
        <ReductionMeter {...steady(4)} orientation="vertical" label="Low" />
        <ReductionMeter {...steady(18)} orientation="vertical" label="High" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("img")).toHaveLength(7);
    await expect(canvas.getByRole("img", { name: "No reading" })).toHaveAttribute("data-reading", "none");
    await waitFor(() => expect(canvas.getByRole("img", { name: "Full" })).toHaveAttribute("data-reading", "shown"));
  },
};

/** The same set under the example harbor brand in dark, so the accessibility check covers its contrast too. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
