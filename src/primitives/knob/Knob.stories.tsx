import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import { underTouch } from "../../test/touch-rules";
import { Knob, type KnobProps } from "./Knob";

/** The story holds the value, as an app does: a change is shown, a cancel shows the start again. */
function Held(args: KnobProps) {
  const [value, setValue] = useState(args.value);
  return (
    <Knob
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
  title: "Primitives/Knob",
  component: Knob,
  args: {
    label: "Mix",
    value: 0.5,
    onBegin: fn(),
    onChange: fn(),
    onEnd: fn(),
    onCancel: fn(),
  },
  render: (args) => <Held {...args} />,
} satisfies Meta<typeof Knob>;

export default meta;
type Story = StoryObj<typeof meta>;

/** At the middle, the pointer straight up; the arrows turn it, Enter ends the gesture. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const slider = canvas.getByRole("slider", { name: "Mix" });
    slider.focus();
    await userEvent.keyboard("{ArrowUp}{PageUp}{Enter}");
    await expect(slider).toHaveAttribute("aria-valuetext", "0.61");
    await expect(args.onEnd).toHaveBeenCalledWith(0.61);
  },
};

/** A vertical drag turns it: up is more. */
export const Dragged: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const slider = canvas.getByRole("slider");
    const dial = canvasElement.querySelector(".pb-knob-body");
    if (dial === null) throw new Error("no dial");
    const box = dial.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const at = (type: string, clientY: number) =>
      dial.dispatchEvent(
        new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, isPrimary: true, clientX: x, clientY }),
      );
    const y = box.top + box.height / 2;
    at("pointerdown", y);
    await expect(slider).toHaveFocus();
    at("pointermove", y - 40);
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "0.70"));
    at("pointerup", y - 40);
    await expect(args.onEnd).toHaveBeenLastCalledWith(0.7);
  },
};

/** A level in decibels, its min silence, reset to 0 dB by a double-click. */
export const DecibelSilentMin: Story = {
  args: {
    label: "Level",
    value: -60,
    min: -60,
    max: 12,
    taper: "db",
    decimals: 1,
    unit: "dB",
    minIsSilence: true,
    resetValue: 0,
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const slider = canvas.getByRole("slider", { name: "Level" });
    await expect(canvas.getByText("-∞ dB")).toBeVisible();
    const dial = canvasElement.querySelector(".pb-knob-body");
    if (dial === null) throw new Error("no dial");
    await userEvent.dblClick(dial);
    await expect(slider).toHaveAttribute("aria-valuetext", "0.0 dB");
  },
};

/** The arc and the pointer at the ends: the min at the lower left, the max at the lower right. */
export const Ends: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "var(--pb-space-4)" }}>
      <Held {...args} label="Min" value={0} />
      <Held {...args} label="Max" value={1} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [low, high] = [...canvasElement.querySelectorAll(".pb-knob-dial")];
    if (low === undefined || high === undefined) throw new Error("no dials");
    // -135 degrees and +135 degrees: the same cosine, opposite sines.
    const matrix = (element: Element) =>
      getComputedStyle(element, "::after")
        .transform.replace(/^matrix\(|\)$/g, "")
        .split(",")
        .map(Number);
    const [a1, b1] = matrix(low);
    const [a2, b2] = matrix(high);
    await expect(a1).toBeCloseTo(-Math.SQRT1_2, 3);
    await expect(a2).toBeCloseTo(-Math.SQRT1_2, 3);
    await expect(b1).toBeCloseTo(-Math.SQRT1_2, 3);
    await expect(b2).toBeCloseTo(Math.SQRT1_2, 3);
  },
};

/** Read-only: focusable, the arc muted, its reason the tooltip and the description. */
export const ReadOnly: Story = {
  args: { readOnly: true, reason: "Held by another editor" },
  play: async ({ args, canvas, userEvent }) => {
    const slider = canvas.getByRole("slider");
    await expect(slider).toHaveAccessibleDescription("Held by another editor");
    slider.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(args.onBegin).not.toHaveBeenCalled();
  },
};

/** Disabled: no focus, muted. */
export const Disabled: Story = {
  args: { disabled: true, reason: "Not connected" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider")).toBeDisabled();
  },
};

/** Focused: the ring round the dial, 2 px in the accent. */
export const Focused: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.tab();
    const dial = canvasElement.querySelector(".pb-knob-dial");
    if (dial === null) throw new Error("no dial");
    await expect(getComputedStyle(dial).outlineStyle).toBe("solid");
    await expect(getComputedStyle(dial).outlineWidth).toBe("2px");
  },
};

/** Right-to-left text: the knob still turns clockwise, and the right arrow is still more. */
export const RightToLeft: Story = {
  render: (args) => (
    <div dir="rtl">
      <Held {...args} />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const slider = canvas.getByRole("slider");
    slider.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(slider).toHaveAttribute("aria-valuetext", "0.51");
  },
};

/** On a touch screen the dial keeps its 28 px, and its hit area is 36 px. */
export const Touch: Story = {
  play: async ({ canvasElement }) => {
    const body = canvasElement.querySelector(".pb-knob-body");
    if (body === null) throw new Error("no dial");
    await underTouch(async () => {
      await expect(body.getBoundingClientRect().width).toBe(28);
      await expect(getComputedStyle(body, "::after").width).toBe("36px");
    });
  },
};

/** A row of them, every look. */
export const All: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "var(--pb-space-3)", alignItems: "flex-start" }}>
      <Held {...args} label="Mix" />
      <Held {...args} label="Level" value={-6} min={-60} max={12} taper="db" decimals={1} unit="dB" minIsSilence />
      <Held {...args} label="Frequency" value={1000} min={20} max={20000} taper="log" decimals={0} unit="Hz" />
      <Held {...args} label="Held" readOnly reason="Held elsewhere" />
      <Held {...args} label="Off" disabled reason="Not connected" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("slider")).toHaveLength(5);
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
