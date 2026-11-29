import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import { underTouch } from "../../test/touch-rules";
import { Field } from "../field";
import { Fader, type FaderProps } from "./Fader";

/** The story holds the value, as an app does: a change is shown, a cancel shows the start again. */
function Held(args: FaderProps) {
  const [value, setValue] = useState(args.value);
  return (
    <div style={{ maxWidth: "320px" }}>
      <Fader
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
    </div>
  );
}

const meta = {
  title: "Primitives/Fader",
  component: Fader,
  args: {
    label: "Mix",
    value: 0.5,
    onBegin: fn(),
    onChange: fn(),
    onEnd: fn(),
    onCancel: fn(),
  },
  render: (args) => <Held {...args} />,
} satisfies Meta<typeof Fader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Linear, 0 to 1 at two places: the arrows step 1 % of the travel, the focus leaving ends the gesture. */
export const Linear: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const slider = canvas.getByRole("slider", { name: "Mix" });
    slider.focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect(slider).toHaveAttribute("aria-valuetext", "0.52");
    await expect(args.onBegin).toHaveBeenCalled();
    slider.blur();
    await expect(args.onEnd).toHaveBeenLastCalledWith(0.52);
  },
};

/** A level in decibels on the db taper, its min silence: the min end reads "-∞ dB". */
export const DecibelSilentMin: Story = {
  args: {
    label: "Level",
    value: -80,
    min: -80,
    max: 12,
    taper: "db",
    decimals: 1,
    unit: "dB",
    minIsSilence: true,
    resetValue: 0,
  },
  play: async ({ canvas, userEvent }) => {
    const slider = canvas.getByRole("slider", { name: "Level" });
    await expect(slider).toHaveAttribute("aria-valuetext", "-∞ dB");
    await expect(canvas.getByText("-∞ dB")).toBeVisible();
    slider.focus();
    await userEvent.keyboard("{Delete}");
    await expect(slider).toHaveAttribute("aria-valuetext", "0.0 dB");
    // 0 dB is three quarters of the travel on this taper.
    await expect(slider).toHaveValue("750");
  },
};

/** A frequency on the log taper: the middle of the travel is the geometric middle. */
export const Logarithmic: Story = {
  args: { label: "Frequency", value: 632, min: 20, max: 20000, taper: "log", decimals: 0, unit: "Hz" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider")).toHaveValue("500");
  },
};

/** A press moves the thumb to the pointer, a drag follows it, the release ends the gesture. */
export const Dragged: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const slider = canvas.getByRole("slider");
    const track = canvasElement.querySelector(".pb-fader-track")?.getBoundingClientRect();
    const surface = canvasElement.querySelector(".pb-fader-surface");
    if (track === undefined || surface === null) throw new Error("no track");
    const y = track.top + track.height / 2;
    const at = (type: string, clientX: number) =>
      surface.dispatchEvent(
        new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, isPrimary: true, clientX, clientY: y }),
      );
    at("pointerdown", track.left + track.width * 0.25);
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "0.25"));
    await expect(slider).toHaveFocus();
    at("pointermove", track.left + track.width * 0.9);
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "0.90"));
    at("pointerup", track.left + track.width * 0.9);
    await expect(args.onEnd).toHaveBeenLastCalledWith(0.9);
  },
};

/** Escape during a drag cancels it: the start value comes back and the gesture is not ended. */
export const Cancelled: Story = {
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const slider = canvas.getByRole("slider");
    const track = canvasElement.querySelector(".pb-fader-track")?.getBoundingClientRect();
    const surface = canvasElement.querySelector(".pb-fader-surface");
    if (track === undefined || surface === null) throw new Error("no track");
    const y = track.top + track.height / 2;
    const at = (type: string, clientX: number) =>
      surface.dispatchEvent(
        new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, isPrimary: true, clientX, clientY: y }),
      );
    at("pointerdown", track.left + track.width * 0.8);
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "0.80"));
    await userEvent.keyboard("{Escape}");
    await expect(args.onCancel).toHaveBeenCalledWith(0.5);
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "0.50"));
    at("pointerup", track.left + track.width * 0.8);
    await expect(args.onEnd).not.toHaveBeenCalled();
  },
};

/** Vertical: the min end at the bottom, the words under the track. */
export const Vertical: Story = {
  args: { orientation: "vertical", value: 0.75 },
  play: async ({ canvasElement }) => {
    const track = canvasElement.querySelector(".pb-fader-track")?.getBoundingClientRect();
    const thumb = canvasElement.querySelector(".pb-fader-thumb")?.getBoundingClientRect();
    if (track === undefined || thumb === undefined) throw new Error("no track");
    await expect(track.height).toBeGreaterThan(track.width);
    await expect(Math.abs(thumb.top + thumb.height / 2 - (track.bottom - track.height * 0.75))).toBeLessThanOrEqual(1);
  },
};

/** Read-only: focusable and read, the value in the muted tone, its reason under the track. */
export const ReadOnly: Story = {
  args: { readOnly: true, reason: "Held by another editor" },
  play: async ({ args, canvas, userEvent }) => {
    const slider = canvas.getByRole("slider");
    await expect(slider).toHaveAttribute("aria-readonly", "true");
    await expect(slider).toHaveAccessibleDescription("Held by another editor");
    slider.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onBegin).not.toHaveBeenCalled();
  },
};

/** Disabled: no focus, muted, its reason under the track. */
export const Disabled: Story = {
  args: { disabled: true, reason: "Not connected" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider")).toBeDisabled();
    await expect(canvas.getByText("Not connected")).toBeVisible();
  },
};

/** In a Field, which names it and describes it. */
export const InField: Story = {
  args: { label: undefined },
  render: (args) => (
    <div style={{ maxWidth: "360px" }}>
      <Field label="Blend" hint="How much of the second input">
        <Fader {...args} />
      </Field>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider", { name: "Blend" })).toHaveAccessibleDescription(
      "How much of the second input",
    );
  },
};

/** Focused: the ring is drawn on the thumb, 2 px in the accent. */
export const Focused: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole("slider")).toHaveFocus();
    const thumb = canvasElement.querySelector(".pb-fader-thumb");
    if (thumb === null) throw new Error("no thumb");
    await expect(getComputedStyle(thumb).outlineStyle).toBe("solid");
    await expect(getComputedStyle(thumb).outlineWidth).toBe("2px");
  },
};

/** Right-to-left text: the min end at the right, the left arrow is more. */
export const RightToLeft: Story = {
  render: (args) => (
    <div dir="rtl">
      <Held {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const track = canvasElement.querySelector(".pb-fader-track")?.getBoundingClientRect();
    const fill = canvasElement.querySelector(".pb-fader-fill")?.getBoundingClientRect();
    if (track === undefined || fill === undefined) throw new Error("no track");
    // The fill starts at the right end, the min's.
    await expect(fill.right).toBeCloseTo(track.right, 0);
    await expect(fill.left).toBeGreaterThan(track.left + track.width / 4);
    const slider = canvas.getByRole("slider");
    slider.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(slider).toHaveAttribute("aria-valuetext", "0.51");
  },
};

/** On a touch screen the surface is 36 px across the track. */
export const Touch: Story = {
  play: async ({ canvasElement }) => {
    const surface = canvasElement.querySelector(".pb-fader-surface");
    if (surface === null) throw new Error("no surface");
    await underTouch(async () => {
      await expect(surface.getBoundingClientRect().height).toBe(36);
    });
  },
};

/** A wheel over the focused fader steps it as the arrows do and keeps the page still; unfocused, it is the page's. */
export const Wheel: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const slider = canvas.getByRole("slider");
    const surface = canvasElement.querySelector(".pb-fader-surface");
    if (surface === null) throw new Error("no surface");
    const wheel = (deltaY: number) =>
      surface.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY }));
    await expect(wheel(-100)).toBe(true);
    await expect(slider).toHaveAttribute("aria-valuetext", "0.50");
    slider.focus();
    await expect(wheel(-100)).toBe(false);
    await expect(wheel(-100)).toBe(false);
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "0.52"));
    await expect(args.onBegin).toHaveBeenCalledTimes(1);
    slider.blur();
    await expect(args.onEnd).toHaveBeenLastCalledWith(0.52);
  },
};

/** The wheel story under the example harbor brand in dark. */
export const WheelHarborDark: Story = { ...Wheel, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const WheelEmberLight: Story = { ...Wheel, globals: { brand: "ember", theme: "light" } };

/** An Alt-press resets to resetValue, in a gesture Enter or the focus leaving ends, as Delete's is. */
export const AltReset: Story = {
  args: { value: 0.8, resetValue: 0.25 },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const slider = canvas.getByRole("slider");
    const track = canvasElement.querySelector(".pb-fader-track")?.getBoundingClientRect();
    const surface = canvasElement.querySelector(".pb-fader-surface");
    if (track === undefined || surface === null) throw new Error("no track");
    const at = (type: string) =>
      surface.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          isPrimary: true,
          altKey: true,
          clientX: track.left + track.width * 0.9,
          clientY: track.top + track.height / 2,
        }),
      );
    at("pointerdown");
    at("pointerup");
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "0.25"));
    await expect(slider).toHaveFocus();
    await expect(args.onEnd).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    await expect(args.onEnd).toHaveBeenLastCalledWith(0.25);
  },
};

/** The Alt-press story under the example harbor brand in dark. */
export const AltResetHarborDark: Story = { ...AltReset, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AltResetEmberLight: Story = { ...AltReset, globals: { brand: "ember", theme: "light" } };

/**
 * On touch the drag takes its own axis alone: a horizontal fader leaves vertical swipes to the page (pan-y), a
 * vertical one sideways swipes (pan-x), unless touchScroll is false. A press the browser takes over for its pan is
 * cancelled, never committed.
 */
export const TouchScroll: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--pb-space-4)", maxWidth: "360px" }}>
      <Held {...args} label="Across" />
      <Held {...args} label="Up" orientation="vertical" />
      <Held {...args} label="Every touch" touchScroll={false} />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const surfaces = [...canvasElement.querySelectorAll(".pb-fader-surface")];
    await expect(surfaces.map((surface) => getComputedStyle(surface).touchAction)).toEqual(["pan-y", "pan-x", "none"]);
    const surface = surfaces[0];
    const track = canvasElement.querySelector(".pb-fader-track")?.getBoundingClientRect();
    if (surface === undefined || track === undefined) throw new Error("no track");
    const at = (type: string) =>
      surface.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          button: 0,
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: track.left + track.width * 0.9,
          clientY: track.top + track.height / 2,
        }),
      );
    const slider = canvas.getByRole("slider", { name: "Across" });
    at("pointerdown");
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "0.90"));
    at("pointercancel");
    await expect(args.onCancel).toHaveBeenCalledWith(0.5);
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "0.50"));
    await expect(args.onEnd).not.toHaveBeenCalled();
  },
};

/** The touch story under the example harbor brand in dark. */
export const TouchScrollHarborDark: Story = { ...TouchScroll, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const TouchScrollEmberLight: Story = { ...TouchScroll, globals: { brand: "ember", theme: "light" } };

/** Every look at once. */
export const All: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--pb-space-4)", maxWidth: "360px" }}>
      <Held {...args} label="Linear" />
      <Held {...args} label="Level" value={-6} min={-80} max={12} taper="db" decimals={1} unit="dB" minIsSilence />
      <Held {...args} label="Read-only" readOnly reason="Held elsewhere" />
      <Held {...args} label="Disabled" disabled reason="Not connected" />
      <div style={{ display: "flex", gap: "var(--pb-space-5)" }}>
        <Held {...args} label="Up" orientation="vertical" value={0.3} />
        <Held {...args} label="Down" orientation="vertical" value={0.9} />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("slider")).toHaveLength(6);
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
