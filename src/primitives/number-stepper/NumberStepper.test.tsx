import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Field } from "../field";
import { NumberStepper, type NumberStepperProps } from "./NumberStepper";

/** A NumberStepper whose value the harness holds, as an app does. */
function Held(props: Omit<NumberStepperProps, "value"> & { initial: number }) {
  const { initial, onChange, onCancel, ...rest } = props;
  const [value, setValue] = useState(initial);
  return (
    <NumberStepper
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

function log() {
  const calls: string[] = [];
  return {
    calls,
    props: {
      onBegin: (v: number) => calls.push(`begin ${v}`),
      onChange: (v: number) => calls.push(`change ${v}`),
      onEnd: (v: number) => calls.push(`end ${v}`),
      onCancel: (v: number) => calls.push(`cancel ${v}`),
    },
  };
}

describe("NumberStepper", () => {
  it("is a spinbutton with its value, range and words, between two steppers", () => {
    render(<NumberStepper label="Count" value={4} min={0} max={10} unit="items" />);
    const field = screen.getByRole("spinbutton", { name: "Count" });
    expect(field).toHaveValue("4");
    expect(field).toHaveAttribute("aria-valuenow", "4");
    expect(field).toHaveAttribute("aria-valuemin", "0");
    expect(field).toHaveAttribute("aria-valuemax", "10");
    expect(field).toHaveAttribute("aria-valuetext", "4 items");
    expect(screen.getByRole("button", { name: "Decrease" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("button", { name: "Increase" })).toBeInTheDocument();
  });

  it("shows the step's places, or its decimals", () => {
    const { rerender } = render(<NumberStepper label="Rate" value={1.5} step={0.25} />);
    expect(screen.getByRole("spinbutton")).toHaveValue("1.50");
    rerender(<NumberStepper label="Rate" value={1.5} step={0.25} decimals={1} />);
    expect(screen.getByRole("spinbutton")).toHaveValue("1.5");
  });

  it("steps by the arrows, ten by Page or Shift, to the ends by Home and End, ending when the focus leaves", async () => {
    const { calls, props } = log();
    render(
      <>
        <Held label="Count" initial={5} min={0} max={100} {...props} />
        <button type="button">next</button>
      </>,
    );
    screen.getByRole("spinbutton").focus();
    await userEvent.keyboard("{ArrowUp}{ArrowDown}{ArrowDown}{PageUp}{Shift>}{ArrowUp}{/Shift}{End}{Home}");
    await userEvent.tab();
    expect(calls).toEqual([
      "begin 5",
      "change 6",
      "change 5",
      "change 4",
      "change 14",
      "change 24",
      "change 100",
      "change 0",
      "end 0",
    ]);
  });

  it("sends a typed number on Enter, clamped and rounded, and ends the gesture", async () => {
    const { calls, props } = log();
    render(<Held label="Count" initial={5} min={0} max={50} step={0.5} {...props} />);
    const field = screen.getByRole("spinbutton");
    await userEvent.clear(field);
    await userEvent.type(field, "72{Enter}");
    expect(calls).toEqual(["begin 5", "change 50", "end 50"]);
    expect(field).toHaveValue("50.0");
    await userEvent.clear(field);
    await userEvent.type(field, "3,26{Enter}");
    expect(calls.slice(3)).toEqual(["begin 50", "change 3.3", "end 3.3"]);
  });

  it("refuses a draft that is no number on Enter, and drops it when the focus leaves", async () => {
    const { calls, props } = log();
    render(<Held label="Count" initial={5} {...props} />);
    const field = screen.getByRole("spinbutton");
    await userEvent.clear(field);
    await userEvent.type(field, "ten{Enter}");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveValue("ten");
    act(() => {
      field.blur();
    });
    expect(field).toHaveValue("5");
    expect(field).not.toHaveAttribute("aria-invalid", "true");
    expect(calls).toEqual(["begin 5", "end 5"]);
  });

  it("steps from a typed number", async () => {
    const onChange = vi.fn();
    render(<Held label="Count" initial={5} onChange={onChange} />);
    const field = screen.getByRole("spinbutton");
    await userEvent.clear(field);
    await userEvent.type(field, "20{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith(21);
  });

  it("cancels on Escape with the start value and the draft dropped, marking the press handled", async () => {
    const { calls, props } = log();
    const behind = vi.fn();
    render(
      <div
        onKeyDown={(event) => {
          behind(event.key);
        }}
      >
        <Held label="Count" initial={5} {...props} />
      </div>,
    );
    const field = screen.getByRole("spinbutton");
    field.focus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    await userEvent.type(field, "9");
    await userEvent.keyboard("{Escape}");
    expect(field).toHaveValue("5");
    expect(calls).toEqual(["begin 5", "change 6", "change 7", "cancel 5"]);
    expect(behind).not.toHaveBeenCalledWith("Escape");
    await userEvent.keyboard("{Escape}");
    expect(behind).toHaveBeenCalledWith("Escape");
  });

  it("makes each stepper press a gesture of its own, or a step in the field's held gesture", async () => {
    const { calls, props } = log();
    render(<Held label="Count" initial={5} {...props} />);
    await userEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(calls).toEqual(["begin 5", "change 6", "end 6"]);
    calls.length = 0;
    screen.getByRole("spinbutton").focus();
    await userEvent.keyboard("{ArrowUp}");
    await userEvent.click(screen.getByRole("button", { name: "Decrease" }));
    expect(screen.getByRole("spinbutton")).toHaveFocus();
    expect(calls).toEqual(["begin 6", "change 7", "change 6"]);
  });

  it("disables a stepper at its end", () => {
    render(<NumberStepper label="Count" value={10} min={0} max={10} />);
    expect(screen.getByRole("button", { name: "Increase" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Decrease" })).toBeEnabled();
  });

  it("is read-only: read, never changed, the reason shown and described", async () => {
    const onBegin = vi.fn();
    render(<NumberStepper label="Count" value={3} readOnly reason="Set by the source" onBegin={onBegin} />);
    const field = screen.getByRole("spinbutton");
    expect(field).toHaveAttribute("readonly");
    expect(field).toHaveAccessibleDescription("Set by the source");
    field.focus();
    await userEvent.keyboard("{ArrowUp}");
    await userEvent.type(field, "7");
    expect(onBegin).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Increase" })).toBeDisabled();
  });

  it("is disabled, with its reason", () => {
    render(<NumberStepper label="Count" value={3} disabled reason="Offline" />);
    expect(screen.getByRole("spinbutton")).toBeDisabled();
    expect(screen.getByText("Offline")).toBeVisible();
  });

  it("takes its words from labels", () => {
    render(<NumberStepper label="Count" value={3} labels={{ decrease: "One fewer", increase: "One more" }} />);
    expect(screen.getByRole("button", { name: "One fewer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "One more" })).toBeInTheDocument();
  });

  it("is wired by a Field", () => {
    render(
      <Field label="Count" hint="Whole items" error="Too many">
        <NumberStepper value={3} />
      </Field>,
    );
    const field = screen.getByRole("spinbutton", { name: "Count" });
    expect(field).toHaveAccessibleDescription("Whole items Too many");
    expect(field).toHaveAttribute("aria-invalid", "true");
  });
});
