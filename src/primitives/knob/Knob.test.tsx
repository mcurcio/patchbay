import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Knob } from "./Knob";
import css from "./Knob.css?raw";

function body(container: HTMLElement): Element {
  const found = container.querySelector(".pb-knob-body");
  if (found === null) throw new Error("no dial");
  return found;
}

describe("Knob", () => {
  it("is a range input named by its label, shown above the dial, with the value's words", () => {
    const { container } = render(<Knob label="Level" value={-6} min={-24} max={24} decimals={1} unit="dB" />);
    const slider = screen.getByRole("slider", { name: "Level" });
    expect(slider).toHaveAttribute("aria-valuetext", "-6.0 dB");
    expect(screen.getByText("Level")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("-6.0 dB")).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("title", "Level -6.0 dB");
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue("--pb-range-travel")).toBe("0.375");
  });

  it("keeps its name for screen readers alone when labelHidden, and its words when showValue is false", () => {
    render(<Knob label="Level" value={0.5} labelHidden showValue={false} />);
    expect(screen.getByRole("slider", { name: "Level" })).toHaveAttribute("aria-valuetext", "0.50");
    expect(screen.queryByText("Level")).toBeNull();
    expect(screen.queryByText("0.50")).toBeNull();
  });

  it("turns by a vertical drag, up is more, Shift ten times finer", () => {
    const calls: string[] = [];
    const { container } = render(
      <Knob
        label="Mix"
        value={0.5}
        onBegin={(v) => calls.push(`begin ${v}`)}
        onChange={(v) => calls.push(`change ${v}`)}
        onEnd={(v) => calls.push(`end ${v}`)}
      />,
    );
    const dial = body(container);
    fireEvent.pointerDown(dial, { button: 0, pointerId: 3, clientY: 100 });
    fireEvent.pointerMove(dial, { pointerId: 3, clientY: 80 });
    fireEvent.pointerMove(dial, { pointerId: 3, clientY: 60, shiftKey: true });
    fireEvent.pointerUp(dial, { pointerId: 3 });
    expect(calls).toEqual(["begin 0.5", "change 0.6", "change 0.61", "end 0.61"]);
  });

  it("cancels a drag on Escape with its start value", async () => {
    const onCancel = vi.fn();
    const onEnd = vi.fn();
    const { container } = render(<Knob label="Mix" value={0.5} onCancel={onCancel} onEnd={onEnd} />);
    const dial = body(container);
    fireEvent.pointerDown(dial, { button: 0, pointerId: 3, clientY: 100 });
    fireEvent.pointerMove(dial, { pointerId: 3, clientY: 40 });
    await userEvent.keyboard("{Escape}");
    fireEvent.pointerUp(dial, { pointerId: 3 });
    expect(onCancel).toHaveBeenCalledWith(0.5);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("steps by the keys, the arrows unmirrored in right-to-left text", async () => {
    const onChange = vi.fn();
    render(
      <div dir="rtl">
        <Knob label="Mix" value={0.5} onChange={onChange} />
      </div>,
    );
    screen.getByRole("slider").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith(0.51);
  });

  it("resets by a double-click", () => {
    const onChange = vi.fn();
    const { container } = render(<Knob label="Mix" value={0.9} resetValue={0} onChange={onChange} />);
    fireEvent.doubleClick(body(container));
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it("is not turned while read-only or disabled, its reason the tooltip and the description", () => {
    const onBegin = vi.fn();
    const { container, rerender } = render(
      <Knob label="Mix" value={0.5} readOnly reason="Held elsewhere" onBegin={onBegin} />,
    );
    expect(screen.getByRole("slider")).toHaveAccessibleDescription("Held elsewhere");
    expect(container.firstElementChild).toHaveAttribute("title", "Mix: Held elsewhere");
    fireEvent.pointerDown(body(container), { button: 0, pointerId: 1, clientY: 10 });
    rerender(<Knob label="Mix" value={0.5} disabled reason="Offline" onBegin={onBegin} />);
    fireEvent.pointerDown(body(container), { button: 0, pointerId: 1, clientY: 10 });
    expect(screen.getByRole("slider")).toBeDisabled();
    expect(onBegin).not.toHaveBeenCalled();
  });

  it("steps by the wheel while focused, the page kept from scrolling", async () => {
    const calls: string[] = [];
    const { container } = render(
      <>
        <Knob
          label="Mix"
          value={0.5}
          onBegin={(v) => calls.push(`begin ${v}`)}
          onChange={(v) => calls.push(`change ${v}`)}
          onEnd={(v) => calls.push(`end ${v}`)}
        />
        <button type="button">next</button>
      </>,
    );
    expect(fireEvent.wheel(body(container), { deltaY: -100 })).toBe(true);
    screen.getByRole("slider").focus();
    expect(fireEvent.wheel(body(container), { deltaY: -200 })).toBe(false);
    await userEvent.tab();
    expect(calls).toEqual(["begin 0.5", "change 0.52", "end 0.52"]);
  });

  it("resets by an Alt-press, and does nothing on one without a resetValue", () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<Knob label="Mix" value={0.9} onChange={onChange} />);
    fireEvent.pointerDown(body(container), { button: 0, pointerId: 1, altKey: true, clientY: 10 });
    expect(onChange).not.toHaveBeenCalled();
    rerender(<Knob label="Mix" value={0.9} resetValue={0} onChange={onChange} />);
    fireEvent.pointerDown(body(container), { button: 0, pointerId: 1, altKey: true, clientY: 10 });
    expect(onChange).toHaveBeenCalledWith(0);
    expect(screen.getByRole("slider")).toHaveFocus();
  });

  it("cancels a drag the browser takes over (pointercancel)", () => {
    const onCancel = vi.fn();
    const onEnd = vi.fn();
    const { container } = render(<Knob label="Mix" value={0.5} onCancel={onCancel} onEnd={onEnd} />);
    fireEvent.pointerDown(body(container), { button: 0, pointerId: 3, clientY: 100 });
    fireEvent.pointerMove(body(container), { pointerId: 3, clientY: 60 });
    fireEvent.pointerCancel(body(container), { pointerId: 3 });
    expect(onCancel).toHaveBeenCalledWith(0.5);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("leaves a sideways touch to the page by default, and takes every touch without touchScroll", () => {
    const { container, rerender } = render(<Knob label="Mix" value={0.5} />);
    expect(body(container)).toHaveAttribute("data-touch-scroll", "");
    rerender(<Knob label="Mix" value={0.5} touchScroll={false} />);
    expect(body(container)).not.toHaveAttribute("data-touch-scroll");
    expect(css).toMatch(/\.pb-knob-body\[data-touch-scroll\]\s*\{[^}]*touch-action:\s*pan-x/);
  });

  it("keeps its drawn size on touch, and grows its hit area to the touch target", () => {
    const touch = /@media \(hover: none\) and \(pointer: coarse\)\s*\{([\s\S]*?)\n\}/.exec(css);
    expect(touch?.[1]).toMatch(/\.pb-knob-body::after\s*\{[^}]*var\(--pb-touch-target\)/);
    expect(touch?.[1]).not.toMatch(/\.pb-knob-dial\s*\{/);
  });
});
