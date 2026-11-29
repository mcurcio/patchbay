import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { underTouch } from "../../test/touch-rules";
import { Field } from "../field";
import { NumberStepper, type NumberStepperProps } from "./NumberStepper";

/** The story holds the value, as an app does. */
function Held(args: NumberStepperProps) {
  const [value, setValue] = useState(args.value);
  return (
    <NumberStepper
      {...args}
      value={value}
      onChange={(next) => {
        setValue(next);
        args.onChange?.(next);
      }}
      onCancel={(start) => {
        setValue(start);
        args.onCancel?.(start);
      }}
    />
  );
}

const meta = {
  title: "Primitives/NumberStepper",
  component: NumberStepper,
  args: {
    label: "Count",
    value: 4,
    min: 0,
    max: 16,
    onBegin: fn(),
    onChange: fn(),
    onEnd: fn(),
    onCancel: fn(),
  },
  render: (args) => <Held {...args} />,
} satisfies Meta<typeof NumberStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The arrows step it, the steppers too; the focus leaving ends the keys' gesture. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole("spinbutton", { name: "Count" });
    field.focus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    await expect(field).toHaveValue("6");
    field.blur();
    await expect(args.onEnd).toHaveBeenLastCalledWith(6);
    await userEvent.click(canvas.getByRole("button", { name: "Decrease" }));
    await expect(field).toHaveValue("5");
    await expect(args.onEnd).toHaveBeenLastCalledWith(5);
  },
};

/** A typed number is a draft until Enter sends it, clamped to the range. */
export const Typed: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole("spinbutton");
    await userEvent.clear(field);
    await userEvent.type(field, "40{Enter}");
    await expect(field).toHaveValue("16");
    await expect(args.onEnd).toHaveBeenLastCalledWith(16);
  },
};

/** A draft that is no number is refused on Enter: the field is marked invalid until it changes. */
export const Refused: Story = {
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole("spinbutton");
    await userEvent.clear(field);
    await userEvent.type(field, "lots{Enter}");
    await expect(field).toHaveAttribute("aria-invalid", "true");
  },
};

/** Escape cancels: the start value back and the draft dropped. */
export const Cancelled: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole("spinbutton");
    field.focus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{Escape}");
    await expect(field).toHaveValue("4");
    await expect(args.onCancel).toHaveBeenCalledWith(4);
  },
};

/** A decimal with a unit, stepped by a quarter at two places. */
export const DecimalWithUnit: Story = {
  args: { label: "Delay", value: 1.5, min: 0, max: 10, step: 0.25, unit: "s" },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("spinbutton", { name: "Delay" });
    await expect(field).toHaveValue("1.50");
    await expect(field).toHaveAttribute("aria-valuetext", "1.50 s");
    await expect(canvas.getByText("s")).toBeVisible();
  },
};

/** At its max, the plus is disabled. */
export const AtMax: Story = {
  args: { value: 16 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Increase" })).toBeDisabled();
  },
};

/** Read-only: read, never changed, its reason under it. */
export const ReadOnly: Story = {
  args: { readOnly: true, reason: "Set by the source" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("spinbutton")).toHaveAccessibleDescription("Set by the source");
    await expect(canvas.getByRole("button", { name: "Increase" })).toBeDisabled();
  },
};

/** Disabled, with its reason. */
export const Disabled: Story = {
  args: { disabled: true, reason: "Not connected" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("spinbutton")).toBeDisabled();
  },
};

/** In a Field, which names it. */
export const InField: Story = {
  args: { label: undefined },
  render: (args) => (
    <Field label="Copies" hint="Up to sixteen">
      <Held {...args} />
    </Field>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("spinbutton", { name: "Copies" })).toHaveAccessibleDescription("Up to sixteen");
  },
};

/** Right-to-left text: the minus at the inline start, the right. */
export const RightToLeft: Story = {
  render: (args) => (
    <div dir="rtl">
      <Held {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const minus = canvas.getByRole("button", { name: "Decrease" }).getBoundingClientRect();
    const plus = canvas.getByRole("button", { name: "Increase" }).getBoundingClientRect();
    await expect(minus.left).toBeGreaterThan(plus.left);
  },
};

/** On a touch screen the field and both steppers are 36 px tall. */
export const Touch: Story = {
  play: async ({ canvas }) => {
    await underTouch(async () => {
      await expect(canvas.getByRole("spinbutton").getBoundingClientRect().height).toBe(36);
      await expect(canvas.getByRole("button", { name: "Increase" }).getBoundingClientRect().height).toBe(36);
    });
  },
};

/** Every look at once. */
export const All: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--pb-space-4)", justifyItems: "start" }}>
      <Held {...args} />
      <Held {...args} label="Delay" value={1.5} min={0} max={10} step={0.25} unit="s" />
      <Held {...args} label="At max" value={16} />
      <Held {...args} label="Read-only" readOnly reason="Set by the source" />
      <Held {...args} label="Disabled" disabled reason="Not connected" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("spinbutton")).toHaveLength(5);
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
