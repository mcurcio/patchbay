import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { useState } from "react";
import { RelativeTime, type RelativeTimeProps } from "./RelativeTime";

/** A fixed now, so the words in these stories do not move; the Ticking story follows the real clock. */
const NOW = Date.UTC(2026, 10, 29, 15, 4, 5);

/** Five seconds before the story first drew, so its words tick by the second. */
function TickingDemo(props: RelativeTimeProps) {
  const [from] = useState(() => Date.now() - 5_000);
  return (
    <p style={{ margin: 0, fontSize: "var(--pb-text-md)", color: "var(--pb-text)" }}>
      Started <RelativeTime {...props} time={from} />
    </p>
  );
}

const meta = {
  title: "Primitives/RelativeTime",
  component: RelativeTime,
  args: { time: NOW - 3 * 60_000, now: NOW, locale: "en" },
  render: (args) => (
    <p style={{ margin: 0, fontSize: "var(--pb-text-md)", color: "var(--pb-text)" }}>
      Started <RelativeTime {...args} />
    </p>
  ),
} satisfies Meta<typeof RelativeTime>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A past time, said from now; its title and datetime hold the absolute time. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const time = canvasElement.querySelector("time");
    await expect(time).toHaveTextContent("3 minutes ago");
    await expect(time).toHaveAttribute("datetime", new Date(NOW - 3 * 60_000).toISOString());
    await expect(time?.getAttribute("title")).toMatch(/2026/);
  },
};

/** Under the example harbor brand in dark. */
export const DefaultHarborDark: Story = { ...Default, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const DefaultEmberLight: Story = { ...Default, globals: { brand: "ember", theme: "light" } };

/** A time to come. */
export const Future: Story = {
  args: { time: NOW + 5_000 },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("time")).toHaveTextContent("in 5 seconds");
  },
};

/** How long a state has held: the for mode. */
export const For: Story = {
  args: { time: NOW - 2 * 3_600_000, mode: "for" },
  render: (args) => (
    <p style={{ margin: 0, fontSize: "var(--pb-text-md)", color: "var(--pb-text)" }}>
      Running <RelativeTime {...args} />
    </p>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("time")).toHaveTextContent("for 2 hours");
  },
};

/** The short units, for a dense row. */
export const Short: Story = {
  args: { unitDisplay: "short", mode: "for", time: NOW - 12 * 60_000 },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("time")).toHaveTextContent("for 12 min");
  },
};

/** On the real clock: the words follow it every second. */
export const Ticking: Story = {
  args: { now: undefined },
  render: (args) => <TickingDemo {...args} />,
  play: async ({ canvasElement }) => {
    const time = canvasElement.querySelector("time");
    const first = time?.textContent ?? "";
    await expect(first).toMatch(/seconds ago/);
    await waitFor(() => expect(time?.textContent).not.toBe(first), { timeout: 3000 });
  },
};

/** Its words through labels, and Intl's in another locale. */
export const Labels: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--pb-space-2)", color: "var(--pb-text)" }}>
      <RelativeTime {...args} labels={{ ago: (value, unit) => `${String(-value)} ${unit}s back` }} />
      <RelativeTime {...args} locale="de" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [mine, german] = canvasElement.querySelectorAll("time");
    await expect(mine).toHaveTextContent("3 minutes back");
    await expect(german).toHaveTextContent("vor 3 Minuten");
  },
};

/** In right-to-left text, in a right-to-left locale's words. */
export const RightToLeft: Story = {
  args: { locale: "ar" },
  render: (args) => (
    <p dir="rtl" style={{ margin: 0, fontSize: "var(--pb-text-md)", color: "var(--pb-text)" }}>
      <RelativeTime {...args} />
    </p>
  ),
  play: async ({ canvasElement }) => {
    const time = canvasElement.querySelector("time");
    if (time === null) throw new Error("no time");
    await expect(getComputedStyle(time).direction).toBe("rtl");
    await expect(time.textContent).toMatch(/\p{Script=Arabic}/u);
  },
};
