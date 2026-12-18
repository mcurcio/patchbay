import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Transport } from "./Transport";
import css from "./Transport.css?raw";

const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("Transport", () => {
  it("is a named group: play, pause and stop joined as one toolbar, then the rate", () => {
    render(
      <Transport state="stopped" rate={1} onPlay={vi.fn()} onPause={vi.fn()} onStop={vi.fn()} onRateChange={vi.fn()} />,
    );
    const group = screen.getByRole("group", { name: "Transport" });
    expect(group).toHaveClass("pb-transport");
    const toolbar = screen.getByRole("toolbar", { name: "Transport" });
    expect(group).toContainElement(toolbar);
    const [play, pause, stop] = Array.from(toolbar.querySelectorAll("button"));
    expect([play, pause, stop].map((button) => button?.getAttribute("aria-label"))).toEqual(["Play", "Pause", "Stop"]);
    // The pressed button holds the toolbar's one tab stop.
    expect(stop).toHaveAttribute("tabindex", "0");
    expect(play).toHaveAttribute("tabindex", "-1");
    const rate = screen.getByRole("spinbutton", { name: "Rate" });
    expect(rate).toHaveValue("1.0");
    expect(rate).toHaveAttribute("aria-valuetext", "1.0 ×");
  });

  it("presses the button of the app's state, and none for a state it does not know", () => {
    const { rerender } = render(<Transport state="running" onPlay={vi.fn()} onPause={vi.fn()} onStop={vi.fn()} />);
    const pressed = () =>
      screen.getAllByRole("button", { pressed: true }).map((button) => button.getAttribute("aria-label"));
    expect(pressed()).toEqual(["Play"]);
    rerender(<Transport state="paused" onPlay={vi.fn()} onPause={vi.fn()} onStop={vi.fn()} />);
    expect(pressed()).toEqual(["Pause"]);
    rerender(<Transport state="stopped" onPlay={vi.fn()} onPause={vi.fn()} onStop={vi.fn()} />);
    expect(pressed()).toEqual(["Stop"]);
    rerender(<Transport state="seeking" onPlay={vi.fn()} onPause={vi.fn()} onStop={vi.fn()} />);
    expect(screen.queryAllByRole("button", { pressed: true })).toEqual([]);
    expect(screen.getByRole("group")).toHaveAttribute("data-state", "seeking");
  });

  it("asks through each callback, and asks nothing of the state already in force", async () => {
    const user = userEvent.setup();
    const onPlay = vi.fn();
    const onPause = vi.fn();
    const onStop = vi.fn();
    render(
      <Transport
        state="running"
        onPlay={onPlay}
        onPause={onPause}
        onStop={onStop}
        controls={["play", "pause", "stop"]}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(onPlay).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(onPause).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(onStop).toHaveBeenCalledOnce();
    // The state is the app's: it did not pass a new one, so Play is still the pressed button.
    expect(screen.getByRole("button", { name: "Play" })).toHaveAttribute("aria-pressed", "true");
  });

  it("disables a button drawn without its callback, and makes the rate read-only without onRateChange", () => {
    render(<Transport state="running" onPlay={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Play" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Pause" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Stop" })).toBeDisabled();
    const rate = screen.getByRole("spinbutton", { name: "Rate" });
    expect(rate).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Slower" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Faster" })).toBeDisabled();
  });

  it("draws only the controls asked for, in its own order", () => {
    const { rerender } = render(<Transport state="running" controls={["rate", "play"]} onPlay={vi.fn()} />);
    expect(screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual([
      "Play",
      "Slower",
      "Faster",
    ]);
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    rerender(<Transport state="running" controls={["rate"]} />);
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(screen.getByRole("spinbutton", { name: "Rate" })).toBeInTheDocument();
    rerender(<Transport state="running" controls={["play", "pause"]} />);
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });

  it("asks for a new rate by step and by typing, within its range, and for the first rate again on Escape", async () => {
    const user = userEvent.setup();
    const onRateChange = vi.fn();
    render(<Transport state="running" rate={1} rateMax={1.2} onRateChange={onRateChange} />);
    await user.click(screen.getByRole("button", { name: "Faster" }));
    expect(onRateChange).toHaveBeenLastCalledWith(1.1);
    const rate = screen.getByRole("spinbutton", { name: "Rate" });
    await user.clear(rate);
    await user.type(rate, "5{Enter}");
    expect(onRateChange).toHaveBeenLastCalledWith(1.2);
    onRateChange.mockClear();
    await user.click(rate);
    await user.keyboard("{ArrowDown}{ArrowDown}{Escape}");
    expect(onRateChange.mock.calls).toEqual([[0.9], [0.8], [1]]);
  });

  it("takes the rate's step, places and least value", () => {
    render(<Transport state="running" rate={0.5} rateStep={0.25} rateMin={0.25} onRateChange={vi.fn()} />);
    const rate = screen.getByRole("spinbutton", { name: "Rate" });
    expect(rate).toHaveValue("0.50");
    expect(rate).toHaveAttribute("aria-valuemin", "0.25");
  });

  it("reads its note politely, and keeps the region while there is none", () => {
    const { rerender } = render(<Transport state="running" />);
    const region = screen.getByRole("status");
    expect(region).toBeEmptyDOMElement();
    rerender(<Transport state="running" note="Set by hand" actions={<button type="button">Keep</button>} />);
    expect(screen.getByRole("status")).toBe(region);
    expect(region).toHaveTextContent("Set by hand");
    expect(screen.getByRole("button", { name: "Keep" }).parentElement).toHaveClass("pb-transport-actions");
  });

  it("draws its buttons at the compact size when sm", () => {
    render(<Transport state="running" size="sm" />);
    expect(screen.getByRole("group")).toHaveAttribute("data-size", "sm");
    expect(screen.getByRole("button", { name: "Play" })).toHaveAttribute("data-size", "sm");
    expect(plain).toMatch(/\.pb-transport\[data-size="sm"\] \.pb-transport-rate \.pb-number-stepper-input/);
  });

  it("takes the app's name and words", () => {
    render(
      <Transport
        state="running"
        label="Clock"
        labels={{ play: "Abspielen", rate: "Tempo", rateUnit: "x", faster: "Schneller" }}
      />,
    );
    expect(screen.getByRole("group", { name: "Clock" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Abspielen" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Schneller" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Tempo" })).toHaveAttribute("aria-valuetext", "1.0 x");
  });

  it("passes native props and the ref to its root", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Transport ref={ref} id="t" className="mine" state="running" />);
    expect(ref.current).toBe(screen.getByRole("group"));
    expect(ref.current).toHaveAttribute("id", "t");
    expect(ref.current).toHaveClass("pb-transport", "mine");
  });

  it("keeps the touch targets at the compact size", () => {
    const touch = /@media \(hover: none\) and \(pointer: coarse\) \{([\s\S]*)\}\s*$/.exec(plain)?.[1] ?? "";
    expect(touch).toMatch(/min-height: var\(--pb-touch-target\)/);
    expect(touch).toMatch(/height: var\(--pb-touch-target\)/);
  });
});
