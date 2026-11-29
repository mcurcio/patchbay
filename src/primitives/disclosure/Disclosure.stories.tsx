import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { underTouch } from "../../test/touch-rules";
import { Badge } from "../badge";
import { Button } from "../button";
import { Field } from "../field";
import { KeyValue } from "../key-value";
import { TextInput } from "../text-input";
import { Disclosure, type DisclosureProps } from "./Disclosure";

/** Waits for the chevron's turn to finish, so a measure reads where it comes to rest. */
async function settled(root: Element) {
  await Promise.all(root.getAnimations({ subtree: true }).map((animation) => animation.finished));
}

/** The chevron's turn, in degrees, from its computed transform. */
function turn(root: Element): number {
  const chevron = root.querySelector(".pb-disclosure-chevron");
  if (chevron === null) throw new Error("no chevron");
  const matrix = new DOMMatrix(getComputedStyle(chevron).transform);
  return Math.round((Math.atan2(matrix.b, matrix.a) * 180) / Math.PI);
}

const body = (
  <KeyValue
    rows={[
      { key: "Interval", value: "30 s" },
      { key: "Batch", value: "256 items" },
    ]}
  />
);

/** The story holds the state, as an app does. */
function Held(args: DisclosureProps) {
  const [open, setOpen] = useState(args.open ?? false);
  return (
    <Disclosure
      {...args}
      open={open}
      onOpen={(next) => {
        setOpen(next);
        args.onOpen?.(next);
      }}
    />
  );
}

const meta = {
  title: "Primitives/Disclosure",
  component: Disclosure,
  args: { title: "Details", children: body, onOpen: fn() },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Disclosure>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Closed: the chevron points to the inline end and the body is hidden. A press opens it. */
export const Closed: Story = {
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Details" });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByText("Interval")).not.toBeVisible();
    await settled(canvasElement);
    await expect(turn(canvasElement)).toBe(0);
    await userEvent.click(button);
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByText("Interval")).toBeVisible();
    await expect(args.onOpen).toHaveBeenCalledWith(true);
  },
};

/** Open: the chevron points down and the body shows, lined up with the words. */
export const Open: Story = {
  args: { defaultOpen: true },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("button")).toHaveAttribute("aria-expanded", "true");
    await settled(canvasElement);
    await expect(turn(canvasElement)).toBe(90);
    const words = canvasElement.querySelector(".pb-disclosure-title")?.getBoundingClientRect();
    const key = canvas.getByText("Interval").getBoundingClientRect();
    if (words === undefined) throw new Error("no title");
    await expect(key.left).toBeCloseTo(words.left, 0);
  },
};

/** Held by the app: the section shows what the app passes back. */
export const Controlled: Story = {
  render: (args) => <Held {...args} />,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    await expect(args.onOpen).toHaveBeenCalledWith(true);
    await expect(canvas.getByText("Interval")).toBeVisible();
  },
};

/** Enter and Space turn it, as a button; the focus ring is the accent's. */
export const Keyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const button = canvas.getByRole("button");
    await expect(button).toHaveFocus();
    await expect(getComputedStyle(button).outlineWidth).toBe("2px");
    await userEvent.keyboard("{Enter}");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard(" ");
    await expect(button).toHaveAttribute("aria-expanded", "false");
  },
};

/** Under a heading, with a count and an action at the far end, outside the button. */
export const WithHeadingAndActions: Story = {
  args: {
    level: 3,
    defaultOpen: true,
    title: "Inputs",
    actions: (
      <>
        <Badge tone="muted">8</Badge>
        <Button size="sm">Reset</Button>
      </>
    ),
    children: (
      <Field label="Name" layout="inline">
        <TextInput defaultValue="first" />
      </Field>
    ),
  },
  play: async ({ canvas }) => {
    const heading = canvas.getByRole("heading", { level: 3, name: "Inputs" });
    await expect(heading).toContainElement(canvas.getByRole("button", { name: "Inputs" }));
    await expect(canvas.getByRole("button", { name: "Inputs" })).not.toContainElement(
      canvas.getByRole("button", { name: "Reset" }),
    );
  },
};

/** A long title wraps beside the chevron. */
export const LongTitle: Story = {
  args: { title: "A section title long enough to wrap onto a second line in a narrow column, which it does" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button").getBoundingClientRect().height).toBeGreaterThan(28);
  },
};

/** Right-to-left text: closed, the chevron points left; the body lines up from the right. */
export const RightToLeft: Story = {
  render: (args) => (
    <div dir="rtl">
      <Disclosure {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await settled(canvasElement);
    const chevron = canvasElement.querySelector(".pb-disclosure-chevron");
    if (chevron === null) throw new Error("no chevron");
    await expect(new DOMMatrix(getComputedStyle(chevron).transform).a).toBe(-1);
    const button = canvas.getByRole("button").getBoundingClientRect();
    await expect(chevron.getBoundingClientRect().right).toBeGreaterThan(button.right - 20);
    await userEvent.click(canvas.getByRole("button"));
    await settled(canvasElement);
    await expect(turn(canvasElement)).toBe(90);
  },
};

/** On a touch screen the header is a 36 px target with 16 px words. */
export const Touch: Story = {
  play: async ({ canvas }) => {
    await underTouch(async () => {
      const button = canvas.getByRole("button");
      await expect(button.getBoundingClientRect().height).toBe(36);
      await expect(getComputedStyle(button).fontSize).toBe("16px");
    });
  },
};

/** Every look at once. */
export const All: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--pb-space-2)" }}>
      <Disclosure {...args} title="Closed" />
      <Disclosure {...args} title="Open" defaultOpen />
      <Disclosure {...args} title="With a heading and actions" level={4} actions={<Badge tone="warn">2</Badge>} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")).toHaveLength(3);
    await expect(canvas.getByRole("button", { name: "Open" })).toHaveAttribute("aria-expanded", "true");
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
