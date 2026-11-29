import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { underTouch } from "../../test/touch-rules";
import { Field } from "../field";
import { Switch, type SwitchProps } from "./Switch";

/** The story holds the state, as an app does. */
function Held(args: SwitchProps) {
  const [checked, setChecked] = useState(args.checked);
  return (
    <Switch
      {...args}
      checked={checked}
      onChange={(next) => {
        setChecked(next);
        args.onChange?.(next);
      }}
    />
  );
}

/**
 * Waits for the thumb's slide and the track's fill to finish: Storybook may draw a story into the switch the story
 * before left, which then slides from that story's state at --pb-motion-fast.
 */
async function settled(root: Element) {
  await Promise.all(root.getAnimations({ subtree: true }).map((animation) => animation.finished));
}

const meta = {
  title: "Primitives/Switch",
  component: Switch,
  args: { checked: false, label: "Follow the selection", onChange: fn() },
  render: (args) => <Held {...args} />,
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Off: the thumb at the inline start. A press on the words turns it on. */
export const Off: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const control = canvas.getByRole("switch", { name: "Follow the selection" });
    await expect(control).not.toBeChecked();
    await userEvent.click(canvas.getByText("Follow the selection"));
    await expect(control).toBeChecked();
    await expect(args.onChange).toHaveBeenCalledWith(true);
  },
};

/** On: the track filled in the accent, the thumb at the inline end. */
export const On: Story = {
  args: { checked: true },
  play: async ({ canvasElement }) => {
    await settled(canvasElement);
    const track = canvasElement.querySelector(".pb-switch-track");
    const thumb = canvasElement.querySelector(".pb-switch-thumb")?.getBoundingClientRect();
    if (track === null || thumb === undefined) throw new Error("no track");
    // The pointer may rest where the story before pressed, over the switch: the fill is then the accent's hover.
    const hovered = track.closest(".pb-switch")?.matches(":hover") === true;
    const fill = tokenColor(canvasElement, hovered ? "accent-hover" : "accent");
    await expect(getComputedStyle(track).backgroundColor).toBe(fill);
    await expect(thumb.right).toBeCloseTo(track.getBoundingClientRect().right - 3, 0);
  },
};

/** Space and Enter turn it, as a button. */
export const Keyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const control = canvas.getByRole("switch");
    await expect(control).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(control).toBeChecked();
    await userEvent.keyboard("{Enter}");
    await expect(control).not.toBeChecked();
  },
};

/** With its state's word after the track. */
export const ShowState: Story = {
  args: { showState: true, label: undefined, "aria-label": "Follow the selection" },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("Off")).toBeVisible();
    await userEvent.click(canvas.getByRole("switch"));
    await expect(canvas.getByText("On")).toBeVisible();
  },
};

/** Focused: the ring round the track, 2 px in the accent. */
export const Focused: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.tab();
    const track = canvasElement.querySelector(".pb-switch-track");
    if (track === null) throw new Error("no track");
    await expect(getComputedStyle(track).outlineWidth).toBe("2px");
  },
};

export const Disabled: Story = { args: { disabled: true } };

export const DisabledOn: Story = { args: { disabled: true, checked: true } };

/** In a Field, which names and describes it. */
export const InField: Story = {
  args: { label: undefined },
  render: (args) => (
    <Field label="Follow" hint="Keeps the view on the selection" layout="inline">
      <Held {...args} />
    </Field>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("switch", { name: "Follow" })).toHaveAccessibleDescription(
      "Keeps the view on the selection",
    );
  },
};

/** Right-to-left text: on is to the left. */
export const RightToLeft: Story = {
  args: { checked: true },
  render: (args) => (
    <div dir="rtl">
      <Held {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await settled(canvasElement);
    const track = canvasElement.querySelector(".pb-switch-track")?.getBoundingClientRect();
    const thumb = canvasElement.querySelector(".pb-switch-thumb")?.getBoundingClientRect();
    if (track === undefined || thumb === undefined) throw new Error("no track");
    await expect(thumb.left).toBeCloseTo(track.left + 3, 0);
  },
};

/** On a touch screen the switch is a 36 px target. */
export const Touch: Story = {
  play: async ({ canvas }) => {
    await underTouch(async () => {
      await expect(canvas.getByRole("switch").getBoundingClientRect().height).toBe(36);
    });
  },
};

/** Every look at once. */
export const All: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--pb-space-3)", justifyItems: "start" }}>
      <Held {...args} label="Off" />
      <Held {...args} label="On" checked />
      <Held {...args} label="With its word" showState checked />
      <Held {...args} label="Disabled" disabled />
      <Held {...args} label="Disabled, on" disabled checked />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("switch")).toHaveLength(5);
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
