import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { Button } from "../../primitives/button";
import { Transport, type TransportProps, type TransportState } from "./Transport";

/** The story holds the state and the rate, as an app does, and reports each ask. */
function Held(args: TransportProps) {
  const [state, setState] = useState<TransportState>(args.state);
  const [rate, setRate] = useState(args.rate ?? 1);
  return (
    <Transport
      {...args}
      state={state}
      rate={rate}
      onPlay={() => {
        setState("running");
        args.onPlay?.();
      }}
      onPause={() => {
        setState("paused");
        args.onPause?.();
      }}
      onStop={() => {
        setState("stopped");
        args.onStop?.();
      }}
      onRateChange={(next) => {
        setRate(next);
        args.onRateChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Composites/Transport",
  component: Transport,
  args: {
    state: "stopped",
    rate: 1,
    onPlay: fn(),
    onPause: fn(),
    onStop: fn(),
    onRateChange: fn(),
  },
  argTypes: {
    state: { control: "select", options: ["running", "paused", "stopped", "seeking"] },
    size: { control: "inline-radio", options: ["md", "sm"] },
  },
} satisfies Meta<typeof Transport>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Stopped: the stop button pressed. Play asks to run; the app passes the new state back. */
export const Stopped: Story = {
  render: (args) => <Held {...args} />,
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole("button", { name: "Stop" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(canvas.getByRole("button", { name: "Play" }));
    await expect(args.onPlay).toHaveBeenCalledOnce();
    await expect(canvas.getByRole("button", { name: "Play" })).toHaveAttribute("aria-pressed", "true");
  },
};

/** Running: play pressed. A press on it asks nothing; the arrows move between the three buttons. */
export const Running: Story = {
  args: { state: "running" },
  play: async ({ args, canvas, userEvent }) => {
    const play = canvas.getByRole("button", { name: "Play" });
    await userEvent.click(play);
    await expect(args.onPlay).not.toHaveBeenCalled();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("button", { name: "Pause" })).toHaveFocus();
  },
};

export const Paused: Story = { args: { state: "paused" } };

/** A state the transport does not know: no button is pressed. */
export const UnknownState: Story = {
  args: { state: "seeking" },
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByRole("button", { pressed: true })).toEqual([]);
  },
};

/** The rate, stepped and typed: each change asks the app, which passes it back. */
export const Rate: Story = {
  args: { state: "running", rate: 1.5 },
  render: (args) => <Held {...args} />,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Faster" }));
    await expect(args.onRateChange).toHaveBeenLastCalledWith(1.6);
    await expect(canvas.getByRole("spinbutton", { name: "Rate" })).toHaveValue("1.6");
  },
};

/** Pause and stop drawn without their callbacks: disabled, so they never look as if they act. The rate without
 * onRateChange is read-only. */
export const WithoutCallbacks: Story = {
  args: { state: "running", onPause: undefined, onStop: undefined, onRateChange: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Pause" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Stop" })).toBeDisabled();
    await expect(canvas.getByRole("spinbutton", { name: "Rate" })).toHaveAttribute("readonly");
  },
};

/** Read-only: stopped, with no callbacks at all (an app that shows a timebase it does not let the person steer). Every
 * control is disabled, and the stop button still shows the state: the accent on the sunken face. */
export const ReadOnly: Story = {
  args: { state: "stopped", onPlay: undefined, onPause: undefined, onStop: undefined, onRateChange: undefined },
  play: async ({ canvas, canvasElement }) => {
    const stop = canvas.getByRole("button", { name: "Stop", pressed: true });
    await expect(stop).toBeDisabled();
    await expect(getComputedStyle(stop).backgroundColor).toBe(tokenColor(canvasElement, "sunken"));
    await expect(getComputedStyle(stop).color).toBe(tokenColor(canvasElement, "accent"));
    const play = canvas.getByRole("button", { name: "Play" });
    await expect(play).toBeDisabled();
    await expect(getComputedStyle(play).backgroundColor).toBe(tokenColor(canvasElement, "raised"));
  },
};

/** Controls turned off: only play and the rate are drawn. */
export const SomeControls: Story = {
  args: { state: "running", controls: ["play", "rate"] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Pause" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Stop" })).toBeNull();
  },
};

/** The rate alone, with no buttons. */
export const RateOnly: Story = { args: { state: "running", controls: ["rate"], rate: 0.5 } };

/** A short note on how the rate was set, read politely, with the app's action beside it. */
export const WithNote: Story = {
  args: {
    state: "running",
    rate: 1.5,
    note: "Set by hand · saved value 2",
    actions: (
      <Button size="sm" onClick={fn()}>
        Keep
      </Button>
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("Set by hand · saved value 2");
  },
};

/** The compact size, in a box a node's header wide (240 px), without the rate. */
export const Compact: Story = {
  args: { state: "running", size: "sm", controls: ["play", "pause", "stop"] },
  render: (args) => (
    <div style={{ width: 240, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <strong>Clock 1</strong>
      <Transport {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Play" })).toHaveAttribute("data-size", "sm");
  },
};

/** The compact size with the rate and a note. */
export const CompactWithRate: Story = {
  args: { state: "paused", size: "sm", rate: 0.25, rateStep: 0.05, note: "Set by hand" },
};

/** The app's name for what it steers, and its own words. */
export const Labels: Story = {
  args: {
    state: "running",
    label: "Clock",
    labels: {
      play: "Abspielen",
      pause: "Anhalten",
      stop: "Stoppen",
      rate: "Tempo",
      slower: "Langsamer",
      faster: "Schneller",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Clock" })).toBeInTheDocument();
    await expect(canvas.getByRole("toolbar", { name: "Playback" })).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Abspielen" })).toBeInTheDocument();
  },
};

/** Under the example harbor brand in dark, so the accessibility check covers its contrast too. */
export const WithNoteHarborDark: Story = { ...WithNote, globals: { brand: "harbor", theme: "dark" } };

/** And the compact one under the example ember brand in light. */
export const CompactWithRateEmberLight: Story = { ...CompactWithRate, globals: { brand: "ember", theme: "light" } };

/** Running, in the base theme's dark. */
export const RunningDark: Story = { args: { state: "running" }, globals: { theme: "dark" } };
