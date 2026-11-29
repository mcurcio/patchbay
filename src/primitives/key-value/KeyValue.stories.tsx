import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { KeyValue } from "./KeyValue";

const meta = {
  title: "Primitives/KeyValue",
  component: KeyValue,
  args: {
    label: "Facts",
    rows: [
      { key: "Interval", value: "30 s" },
      { key: "Batch", value: "256 items" },
      { key: "Latency", value: "42 ms" },
    ],
  },
} satisfies Meta<typeof KeyValue>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByLabelText("Facts");
    await expect(list.tagName).toBe("DL");
    await expect(within(list).getAllByRole("term")).toHaveLength(3);
  },
};

/** Values tinted by their tone, each with a dot as Pill's; a tone the list does not know draws its value muted. */
export const Tones: Story = {
  args: {
    rows: [
      { key: "Healthy", value: "yes", tone: "ok" },
      { key: "Retries", value: "3 in the last minute", tone: "warn" },
      { key: "Synced", value: "no", tone: "err", title: "Hover: why it matters" },
      { key: "Idle", value: "since 12:04", tone: "quiet" },
      { key: "Schedule", value: "off", tone: "off" },
      { key: "Owner", value: "you", tone: "accent" },
      { key: "Kind", value: "filter", tone: "muted" },
      { key: "Mystery", value: "muted", tone: "unheard-of" },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll(".pb-key-value-dot")).toHaveLength(8);
  },
};

/** A tone the list does not know: its value in muted words. */
export const UnknownTone: Story = {
  args: { rows: [{ key: "Mood", value: "sleepy", tone: "sleeping" }] },
  play: async ({ canvasElement }) => {
    const value = within(canvasElement).getByText("sleepy");
    await expect(getComputedStyle(value).color).toBe(tokenColor(canvasElement, "muted"));
  },
};

/** A long value wraps beside its key; the keys keep their column. */
export const LongValues: Story = {
  args: {
    rows: [
      { key: "Path", value: "/var/lib/some/very/long/path/that/keeps/going/and/going/without/a/space.json" },
      { key: "Note", value: "A value long enough to wrap onto a second line in a narrow panel, which it does." },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 280 }}>
        <Story />
      </div>
    ),
  ],
};

/** Values that are elements: a link, code. */
export const RichValues: Story = {
  args: {
    rows: [
      { key: "Link", value: <a href="#target">target</a> },
      { key: "Code", value: <code>E_GONE</code> },
    ],
  },
};

export const Empty: Story = { args: { rows: [] } };

/** A trailing aside on some rows, in a third column: the recent change beside a running total. A row without one
 * leaves its cell empty. */
export const Asides: Story = {
  args: {
    rows: [
      { key: "Cycles", value: "4096" },
      { key: "Dropped", value: "12", tone: "warn", aside: "+3 lately" },
      { key: "Retries", value: "0", aside: "none lately" },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    const aside = canvas.getByText("+3 lately");
    await expect(aside.tagName).toBe("DD");
    await expect(getComputedStyle(aside).color).toBe(tokenColor(canvasElement, "muted"));
    // The asides line up in their own column at the inline end, past every value.
    const value = canvas.getByText("4096").getBoundingClientRect();
    const other = canvas.getByText("none lately").getBoundingClientRect();
    await expect(aside.getBoundingClientRect().right).toBeCloseTo(other.right, 0);
    await expect(aside.getBoundingClientRect().left).toBeGreaterThan(value.right);
    // Each row stays on a line of its own.
    const keys = canvas.getAllByRole("term").map((term) => term.getBoundingClientRect().top);
    await expect(new Set(keys).size).toBe(3);
  },
};

/** Keys written as code, beside keys in words: a name the app has no words for. */
export const CodeKeys: Story = {
  args: {
    rows: [
      { key: "Interval", value: "30 s" },
      { key: "queue_depth_max", value: "64", keyFont: "code" },
    ],
  },
  play: async ({ canvas }) => {
    const code = getComputedStyle(canvas.getByText("queue_depth_max")).fontFamily;
    await expect(code).not.toBe(getComputedStyle(canvas.getByText("Interval")).fontFamily);
  },
};

/** Right-to-left text: keys at the right, the asides at the left. */
export const RightToLeft: Story = {
  args: Asides.args,
  render: (args) => (
    <div dir="rtl">
      <KeyValue {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const key = canvas.getByText("Cycles").getBoundingClientRect();
    const aside = canvas.getByText("+3 lately").getBoundingClientRect();
    await expect(aside.right).toBeLessThan(key.left);
  },
};

/** Every look at once. */
export const All: Story = {
  args: {
    rows: [
      { key: "Interval", value: "30 s" },
      { key: "Healthy", value: "yes", tone: "ok" },
      { key: "Dropped", value: "12", tone: "warn", aside: "+3 lately" },
      { key: "queue_depth_max", value: "64", keyFont: "code", aside: "steady" },
      { key: "Synced", value: "no", tone: "err" },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("term")).toHaveLength(5);
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
