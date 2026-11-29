import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Field } from "../field";
import { Fader, type FaderProps } from "./Fader";
import css from "./Fader.css?raw";

/** A Fader whose value the harness holds, as an app does: a change is shown, a cancel restores the start. */
function Held(props: Omit<FaderProps, "value"> & { initial: number }) {
  const { initial, onChange, onCancel, ...rest } = props;
  const [value, setValue] = useState(initial);
  return (
    <Fader
      {...rest}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
      onCancel={(start) => {
        setValue(start);
        onCancel?.(start);
      }}
    />
  );
}

const db = { min: -80, max: 12, taper: "db", decimals: 1, unit: "dB", minIsSilence: true } as const;

describe("Fader", () => {
  it("is a range input named by its label, its words the value's", () => {
    render(<Fader label="Level" value={-3.25} {...db} />);
    const slider = screen.getByRole("slider", { name: "Level" });
    expect(slider).toHaveAttribute("aria-valuetext", "-3.3 dB");
    expect(slider).toHaveAttribute("max", "1000");
    expect(screen.getByText("-3.3 dB")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows a silent min by its word, which labels replace", () => {
    const { rerender } = render(<Fader label="Level" value={-80} {...db} />);
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "-∞ dB");
    rerender(<Fader label="Level" value={-80} {...db} labels={{ silence: "off" }} />);
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "off dB");
  });

  it("begins on the first key, changes by each, and ends when the focus leaves", async () => {
    const calls: string[] = [];
    render(
      <>
        <Held
          label="Mix"
          initial={0.5}
          onBegin={(v) => calls.push(`begin ${v}`)}
          onChange={(v) => calls.push(`change ${v}`)}
          onEnd={(v) => calls.push(`end ${v}`)}
        />
        <button type="button">next</button>
      </>,
    );
    screen.getByRole("slider").focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{Shift>}{ArrowLeft}{/Shift}{PageUp}");
    await userEvent.tab();
    expect(calls).toEqual(["begin 0.5", "change 0.51", "change 0.52", "change 0.51", "change 0.61", "end 0.61"]);
  });

  it("ends a key gesture on Enter, and goes to the ends by Home and End", async () => {
    const onEnd = vi.fn();
    render(<Held label="Mix" initial={0.5} onEnd={onEnd} />);
    const slider = screen.getByRole("slider");
    slider.focus();
    await userEvent.keyboard("{End}{Enter}");
    expect(onEnd).toHaveBeenCalledWith(1);
    await userEvent.keyboard("{Home}{Enter}");
    expect(onEnd).toHaveBeenLastCalledWith(0);
  });

  it("cancels on Escape with the start value, and marks the press handled", async () => {
    const onCancel = vi.fn();
    const onEnd = vi.fn();
    const behind = vi.fn();
    render(
      <div
        onKeyDown={(event) => {
          behind(event.key);
        }}
      >
        <Held label="Mix" initial={0.5} onCancel={onCancel} onEnd={onEnd} />
      </div>,
    );
    const slider = screen.getByRole("slider");
    slider.focus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{Escape}");
    expect(onCancel).toHaveBeenCalledWith(0.5);
    expect(slider).toHaveAttribute("aria-valuetext", "0.50");
    expect(behind).not.toHaveBeenCalledWith("Escape");
    // With no gesture held, Escape is not its own and goes on.
    await userEvent.keyboard("{Escape}");
    expect(behind).toHaveBeenCalledWith("Escape");
    slider.blur();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("resets to resetValue by Delete or Backspace, and by a double-click", async () => {
    const onChange = vi.fn();
    const onEnd = vi.fn();
    const { container } = render(
      <Held label="Mix" initial={0.8} resetValue={0.25} onChange={onChange} onEnd={onEnd} />,
    );
    screen.getByRole("slider").focus();
    await userEvent.keyboard("{Delete}");
    expect(onChange).toHaveBeenLastCalledWith(0.25);
    await userEvent.keyboard("{End}{Backspace}");
    expect(onChange).toHaveBeenLastCalledWith(0.25);
    await userEvent.keyboard("{End}{Enter}");
    const surface = container.querySelector(".pb-fader-surface");
    if (surface === null) throw new Error("no surface");
    fireEvent.doubleClick(surface);
    expect(onChange).toHaveBeenLastCalledWith(0.25);
    expect(onEnd).toHaveBeenLastCalledWith(0.25);
  });

  it("leaves Delete alone without a resetValue", async () => {
    const behind = vi.fn();
    render(
      <div
        onKeyDown={(event) => {
          behind(event.key, event.defaultPrevented);
        }}
      >
        <Held label="Mix" initial={0.8} />
      </div>,
    );
    screen.getByRole("slider").focus();
    await userEvent.keyboard("{Delete}");
    expect(behind).toHaveBeenCalledWith("Delete", false);
  });

  it("is focusable but unchanged while read-only, its reason described and its tooltip", async () => {
    const onBegin = vi.fn();
    const behind = vi.fn();
    const { container } = render(
      <div
        onKeyDown={(event) => {
          behind(event.key, event.defaultPrevented);
        }}
      >
        <Fader label="Mix" value={0.5} readOnly reason="Held by another editor" onBegin={onBegin} />
      </div>,
    );
    const slider = screen.getByRole("slider", { name: "Mix" });
    expect(slider).toHaveAttribute("aria-readonly", "true");
    expect(slider).toHaveAccessibleDescription("Held by another editor");
    expect(container.querySelector(".pb-fader")).toHaveAttribute("title", "Held by another editor");
    slider.focus();
    await userEvent.keyboard("{ArrowRight}{End}");
    fireEvent.change(slider, { target: { value: "900" } });
    expect(onBegin).not.toHaveBeenCalled();
    expect(slider).toHaveAttribute("aria-valuetext", "0.50");
    // The keys are still marked handled, so the page does not scroll or the canvas move.
    expect(behind).toHaveBeenCalledWith("ArrowRight", true);
  });

  it("is disabled: no focus, its reason described", () => {
    render(<Fader label="Mix" value={0.5} disabled reason="Offline" />);
    const slider = screen.getByRole("slider");
    expect(slider).toBeDisabled();
    expect(slider).toHaveAccessibleDescription("Offline");
    expect(screen.getByText("Offline")).toBeVisible();
  });

  it("takes a screen reader's adjustment as a step of travel", () => {
    const onBegin = vi.fn();
    const onChange = vi.fn();
    render(
      <Held
        label="Frequency"
        initial={1000}
        min={20}
        max={20000}
        taper="log"
        decimals={0}
        onBegin={onBegin}
        onChange={onChange}
      />,
    );
    fireEvent.change(screen.getByRole("slider"), { target: { value: "500" } });
    expect(onBegin).toHaveBeenCalledWith(1000);
    expect(onChange).toHaveBeenCalledWith(632);
  });

  it("is wired by a Field: its id, its hint and its error", () => {
    render(
      <Field label="Mix" hint="How much of the new" error="Too much">
        <Fader value={0.5} />
      </Field>,
    );
    const slider = screen.getByRole("slider", { name: "Mix" });
    expect(slider).toHaveAccessibleDescription("How much of the new Too much");
    expect(slider).toHaveAttribute("aria-invalid", "true");
  });

  it("ends a held gesture when it becomes disabled, and when it unmounts", async () => {
    const onEnd = vi.fn();
    const { rerender, unmount } = render(<Fader label="Mix" value={0.5} onEnd={onEnd} />);
    screen.getByRole("slider").focus();
    await userEvent.keyboard("{ArrowUp}");
    rerender(<Fader label="Mix" value={0.51} onEnd={onEnd} disabled />);
    expect(onEnd).toHaveBeenCalledTimes(1);
    rerender(<Fader label="Mix" value={0.51} onEnd={onEnd} />);
    screen.getByRole("slider").focus();
    await userEvent.keyboard("{ArrowUp}");
    unmount();
    expect(onEnd).toHaveBeenCalledTimes(2);
  });

  it("begins on a press and ends on its release", () => {
    const onBegin = vi.fn();
    const onEnd = vi.fn();
    const { container } = render(<Fader label="Mix" value={0.5} onBegin={onBegin} onEnd={onEnd} />);
    const surface = container.querySelector(".pb-fader-surface");
    if (surface === null) throw new Error("no surface");
    fireEvent.pointerDown(surface, { button: 0, pointerId: 1 });
    expect(onBegin).toHaveBeenCalledWith(0.5);
    expect(screen.getByRole("slider")).toHaveFocus();
    fireEvent.pointerUp(surface, { pointerId: 1 });
    expect(onEnd).toHaveBeenCalledWith(0.5);
  });

  it("is vertical by orientation, and horizontal for one it does not know", () => {
    const { container, rerender } = render(<Fader label="Mix" value={0.5} orientation="vertical" />);
    expect(container.firstElementChild).toHaveAttribute("data-orientation", "vertical");
    expect(screen.getByRole("slider")).toHaveAttribute("aria-orientation", "vertical");
    rerender(<Fader label="Mix" value={0.5} orientation="diagonal" />);
    expect(container.firstElementChild).toHaveAttribute("data-orientation", "horizontal");
  });

  it("is at least 36 px across its track on a touch screen", () => {
    const touch = /@media \(hover: none\) and \(pointer: coarse\)\s*\{([\s\S]*?)\n\}/.exec(css);
    expect(touch?.[1]).toMatch(/\.pb-fader-surface\s*\{[^}]*block-size:\s*var\(--pb-touch-target\)/);
  });

  it("draws with logical properties only, so it mirrors in right-to-left text", () => {
    expect(css).not.toMatch(/\b(left|right|margin-left|margin-right|padding-left|padding-right)\s*:/);
  });
});
