import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Field } from "../field";
import { Switch } from "./Switch";
import css from "./Switch.css?raw";

describe("Switch", () => {
  it("is a switch, named by its label, its state aria-checked", () => {
    render(<Switch checked={false} label="Follow" />);
    const control = screen.getByRole("switch", { name: "Follow" });
    expect(control).not.toBeChecked();
    expect(control).toHaveAttribute("type", "button");
  });

  it("asks for the other state on a press, on its words, and by Space and Enter", async () => {
    const onChange = vi.fn();
    render(<Switch checked={false} label="Follow" onChange={onChange} />);
    await userEvent.click(screen.getByRole("switch"));
    await userEvent.click(screen.getByText("Follow"));
    screen.getByRole("switch").focus();
    await userEvent.keyboard(" ");
    await userEvent.keyboard("{Enter}");
    expect(onChange.mock.calls).toEqual([[true], [true], [true], [true]]);
  });

  it("is controlled: it changes only when the app passes the state back", async () => {
    const { rerender } = render(<Switch checked={false} aria-label="Follow" />);
    await userEvent.click(screen.getByRole("switch"));
    expect(screen.getByRole("switch")).not.toBeChecked();
    rerender(<Switch checked aria-label="Follow" />);
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("shows the state's word with showState, from labels", () => {
    const { rerender } = render(<Switch checked aria-label="Follow" showState />);
    expect(screen.getByText("On")).toHaveAttribute("aria-hidden", "true");
    rerender(<Switch checked={false} aria-label="Follow" showState labels={{ off: "Paused" }} />);
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Follow" })).toBeInTheDocument();
  });

  it("takes no press while disabled", async () => {
    const onChange = vi.fn();
    const { container } = render(<Switch checked={false} label="Follow" disabled onChange={onChange} />);
    await userEvent.click(screen.getByText("Follow"));
    expect(onChange).not.toHaveBeenCalled();
    expect(container.firstElementChild).toHaveAttribute("data-disabled", "true");
  });

  it("leaves a press its onClick prevented alone", async () => {
    const onChange = vi.fn();
    render(
      <Switch
        checked={false}
        aria-label="Follow"
        onChange={onChange}
        onClick={(e) => {
          e.preventDefault();
        }}
      />,
    );
    await userEvent.click(screen.getByRole("switch"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("passes the ref, id and aria props to the button, so a Field wires it", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Field label="Follow" hint="Keeps the view on the selection">
        <Switch ref={ref} checked />
      </Field>,
    );
    const control = screen.getByRole("switch", { name: "Follow" });
    expect(ref.current).toBe(control);
    expect(control).toHaveAccessibleDescription("Keeps the view on the selection");
  });

  it("puts className on its row with a label, on the button without", () => {
    const { container, rerender } = render(<Switch checked label="Follow" className="mine" />);
    expect(container.firstElementChild).toHaveClass("pb-switch-row", "mine");
    rerender(<Switch checked aria-label="Follow" className="mine" />);
    expect(screen.getByRole("switch")).toHaveClass("pb-switch", "mine");
  });

  it("is a 36 px target on a touch screen, and draws with logical properties", () => {
    const touch = /@media \(hover: none\) and \(pointer: coarse\)\s*\{([\s\S]*?)\n\}/.exec(css);
    expect(touch?.[1]).toMatch(/min-block-size:\s*var\(--pb-touch-target\)/);
    expect(css).not.toMatch(/\b(left|right|margin-left|margin-right)\s*:/);
  });
});
