import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { expect, waitFor } from "storybook/test";
import type { LiveSubscribe } from "../../hooks";
import { Button } from "../../primitives";
import type { MeterHandle } from "../meter";
import { Lamp, type LampState } from "./Lamp";

/** A state that stays put, for the stories that check what is drawn. */
function steady(on: LampState) {
  const subscribe: LiveSubscribe = () => () => undefined;
  return { subscribe, read: () => on };
}

/** A state that flips every `everyMs`, read 30 times a second while anything listens. */
function flipping(everyMs = 700) {
  let on = false;
  const listeners = new Set<() => void>();
  let timer: number | undefined;
  const subscribe: LiveSubscribe = (listener) => {
    listeners.add(listener);
    if (timer === undefined) {
      const start = performance.now();
      timer = window.setInterval(() => {
        on = Math.floor((performance.now() - start) / everyMs) % 2 === 1;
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
  return { subscribe, read: (): LampState => on };
}

const box = { padding: "var(--pb-space-3)", background: "var(--pb-raised)" };

const meta = {
  title: "Graph/Lamp",
  component: Lamp,
  args: { ...steady(true), label: "Open" },
  argTypes: {
    tone: { control: "select", options: ["ok", "warn", "err", "quiet", "accent", "sparkly"] },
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
} satisfies Meta<typeof Lamp>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On: a disc filled in its tone, its name saying so. */
export const On: Story = {
  play: async ({ canvas }) => {
    const lamp = canvas.getByRole("img", { name: "Open: on" });
    await expect(lamp).toHaveAttribute("data-state", "on");
    await expect(getComputedStyle(lamp).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  },
};

/** Off: a ring in the quiet tone, hollow, its name saying so. */
export const Off: Story = {
  args: { ...steady(false) },
  play: async ({ canvas }) => {
    const lamp = canvas.getByRole("img", { name: "Open: off" });
    await expect(getComputedStyle(lamp).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    await expect(getComputedStyle(lamp).borderStyle).toBe("solid");
  },
};

/** No reading: an empty dashed outline. */
export const NoReading: Story = {
  args: { ...steady(null) },
  play: async ({ canvas }) => {
    const lamp = canvas.getByRole("img", { name: "Open: no reading" });
    await expect(getComputedStyle(lamp).borderStyle).toBe("dashed");
  },
};

/** Flipping: the name and the tooltip follow the state. */
export const Flipping: Story = {
  args: { ...flipping(300) },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole("img", { name: "Open: on" })).toBeInTheDocument());
    await waitFor(() => expect(canvas.getByRole("img", { name: "Open: off" })).toBeInTheDocument());
  },
};

/** Every tone lit, and one it does not know lit in --pb-muted. */
export const Tones: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "var(--pb-space-4)", alignItems: "center" }}>
      {["ok", "warn", "err", "quiet", "accent", "sparkly"].map((tone) => (
        <Lamp key={tone} {...steady(true)} tone={tone} label={tone} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("img")).toHaveLength(6);
    const known = getComputedStyle(canvas.getByRole("img", { name: "ok: on" })).backgroundColor;
    const unknown = getComputedStyle(canvas.getByRole("img", { name: "sparkly: on" })).backgroundColor;
    await expect(unknown).not.toBe(known);
  },
};

/** Its words are the app's, through `labels`: the state's words and how the name joins them. */
export const Labels: Story = {
  args: {
    ...steady(false),
    label: "Way",
    labels: {
      title: (on) => (on === null ? "unknown" : on ? "open" : "closed"),
      named: (name, state) => `${name} is ${state}`,
    },
  },
  play: async ({ canvas }) => {
    const lamp = canvas.getByRole("img", { name: "Way is closed" });
    await expect(lamp).toHaveAttribute("title", "closed");
  },
};

/** reset(): when the source closes, no reading. */
function ResetDemo() {
  const lamp = useRef<MeterHandle>(null);
  const [source, setSource] = useState(() => steady(true));
  return (
    <div style={{ display: "grid", gap: "var(--pb-space-3)", justifyItems: "start" }}>
      <Lamp ref={lamp} {...source} label="Open" />
      <Button
        onClick={() => {
          setSource(steady(null));
          lamp.current?.reset();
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
    await expect(canvas.getByRole("img", { name: "Open: on" })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Close the source" }));
    await expect(canvas.getByRole("img", { name: "Open: no reading" })).toHaveAttribute("data-state", "none");
  },
};

/** On, off and no reading in each tone, under each brand and theme. */
export const All: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--pb-space-3)" }}>
      {["ok", "warn", "err", "quiet", "accent"].map((tone) => (
        <div key={tone} style={{ display: "flex", gap: "var(--pb-space-4)", alignItems: "center" }}>
          <Lamp {...steady(true)} tone={tone} label={`${tone} on`} />
          <Lamp {...steady(false)} tone={tone} label={`${tone} off`} />
          <Lamp {...steady(null)} tone={tone} label={`${tone} none`} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("img")).toHaveLength(15);
    await expect(canvas.getByRole("img", { name: "err off: off" })).toHaveAttribute("data-state", "off");
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
