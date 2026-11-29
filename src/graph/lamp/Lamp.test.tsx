// Lamp: its state from the reading (on, off, no reading, anything else no reading), the state in its accessible name
// and tooltip, its words, the open tone, reset, writing the DOM only when the state changes, no re-renders for a
// reading, and the stylesheet's rules.
import { act, render, screen } from "@testing-library/react";
import { createRef, Profiler } from "react";
import { describe, expect, it, vi } from "vitest";
import type { LiveSubscribe } from "../../hooks";
import type { MeterHandle } from "../meter";
import { defaultLampLabels, Lamp, type LampState } from "./Lamp";
import css from "./Lamp.css?raw";

function source(initial: LampState = null) {
  let value: unknown = initial;
  const listeners = new Set<() => void>();
  const subscribe: LiveSubscribe = (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return {
    subscribe,
    read: () => value as LampState,
    set(next: unknown) {
      value = next;
      act(() => {
        for (const listener of listeners) listener();
      });
    },
    listeners,
  };
}

const lamp = () => screen.getByRole("img");

describe("Lamp", () => {
  it("says its state in its accessible name and tooltip: on, off, no reading", () => {
    const hot = source(true);
    render(<Lamp subscribe={hot.subscribe} read={hot.read} />);
    expect(lamp()).toHaveAccessibleName("Light: on");
    expect(lamp()).toHaveAttribute("title", "on");
    expect(lamp()).toHaveAttribute("data-state", "on");
    hot.set(false);
    expect(lamp()).toHaveAccessibleName("Light: off");
    expect(lamp()).toHaveAttribute("title", "off");
    expect(lamp()).toHaveAttribute("data-state", "off");
    hot.set(null);
    expect(lamp()).toHaveAccessibleName("Light: no reading");
    expect(lamp()).toHaveAttribute("data-state", "none");
  });

  it("reads anything but true and false as no reading", () => {
    const hot = source(true);
    render(<Lamp subscribe={hot.subscribe} read={hot.read} />);
    for (const odd of [undefined, 1, "on", Number.NaN]) {
      hot.set(true);
      hot.set(odd);
      expect(lamp()).toHaveAttribute("data-state", "none");
    }
  });

  it("is named by its label, with the state", () => {
    const hot = source(false);
    render(<Lamp subscribe={hot.subscribe} read={hot.read} label="Open" />);
    expect(lamp()).toHaveAccessibleName("Open: off");
  });

  it("takes its words from labels, merged over the defaults", () => {
    expect(defaultLampLabels.name).toBe("Light");
    expect([true, false, null].map((on) => defaultLampLabels.title(on))).toEqual(["on", "off", "no reading"]);
    const hot = source(true);
    const { rerender } = render(
      <Lamp
        subscribe={hot.subscribe}
        read={hot.read}
        labels={{ title: (on) => (on === null ? "unknown" : on ? "open" : "closed") }}
      />,
    );
    expect(lamp()).toHaveAccessibleName("Light: open");
    expect(lamp()).toHaveAttribute("title", "open");
    rerender(
      <Lamp
        subscribe={hot.subscribe}
        read={hot.read}
        label="Way"
        labels={{ named: (name, state) => `${name} is ${state}` }}
      />,
    );
    expect(lamp()).toHaveAccessibleName("Way is on");
  });

  it("keeps its painted state through a re-render that changes its words", () => {
    const hot = source(true);
    const { rerender } = render(<Lamp subscribe={hot.subscribe} read={hot.read} label="A" />);
    rerender(<Lamp subscribe={hot.subscribe} read={hot.read} label="B" className="mine" />);
    expect(lamp()).toHaveAccessibleName("B: on");
    expect(lamp()).toHaveAttribute("data-state", "on");
    expect(lamp()).toHaveClass("pb-lamp", "mine");
  });

  it.each(["ok", "warn", "err", "quiet", "accent", "sparkly"])("sets the %s tone", (tone) => {
    const hot = source(true);
    render(<Lamp subscribe={hot.subscribe} read={hot.read} tone={tone} />);
    expect(lamp()).toHaveAttribute("data-tone", tone);
  });

  it("is ok by default", () => {
    const hot = source(true);
    render(<Lamp subscribe={hot.subscribe} read={hot.read} />);
    expect(lamp()).toHaveAttribute("data-tone", "ok");
  });

  it("resets to no reading", () => {
    const hot = source(true);
    const handle = createRef<MeterHandle>();
    render(<Lamp subscribe={hot.subscribe} read={hot.read} ref={handle} />);
    act(() => {
      handle.current?.reset();
    });
    expect(lamp()).toHaveAttribute("data-state", "none");
    expect(lamp()).toHaveAccessibleName("Light: no reading");
  });

  it("writes its words only when the state changes", () => {
    const hot = source(true);
    const title = vi.fn((on: LampState) => String(on));
    render(<Lamp subscribe={hot.subscribe} read={hot.read} labels={{ title }} />);
    title.mockClear();
    for (let i = 0; i < 30; i++) hot.set(true);
    expect(title).not.toHaveBeenCalled();
    hot.set(false);
    expect(title).toHaveBeenCalledTimes(1);
  });

  it("never re-renders for a reading", () => {
    const hot = source(false);
    const renders = vi.fn();
    render(
      <Profiler id="lamp" onRender={renders}>
        <Lamp subscribe={hot.subscribe} read={hot.read} />
      </Profiler>,
    );
    const before = renders.mock.calls.length;
    for (let i = 0; i < 50; i++) hot.set(i % 3 === 0 ? null : i % 2 === 0);
    expect(renders.mock.calls.length).toBe(before);
  });

  it("unsubscribes on unmount", () => {
    const hot = source(true);
    const { unmount } = render(<Lamp subscribe={hot.subscribe} read={hot.read} />);
    unmount();
    expect(hot.listeners.size).toBe(0);
  });

  it("passes native props through", () => {
    const hot = source();
    render(<Lamp subscribe={hot.subscribe} read={hot.read} data-testid="l" id="lamp-1" />);
    expect(screen.getByTestId("l")).toHaveAttribute("id", "lamp-1");
  });
});

describe("Lamp's stylesheet", () => {
  it("animates nothing", () => {
    expect(css).not.toMatch(/\b(animation|transition)\s*:/);
  });

  it("draws on, off and no reading as three shapes: a filled disc, a ring, a dashed outline", () => {
    expect(css).toMatch(/\.pb-lamp \{[^}]*border: 2px solid var\(--pb-quiet\);[^}]*background: none;/);
    expect(css).toMatch(/\.pb-lamp\[data-state="on"\] \{[^}]*background: var\(--_pb-lamp-tone\);/);
    expect(css).toMatch(/\.pb-lamp\[data-state="none"\] \{[^}]*border: 1px dashed var\(--pb-line-strong\);/);
  });

  it("lights a tone it does not know in --pb-muted", () => {
    expect(css).toMatch(/\.pb-lamp \{[^}]*--_pb-lamp-tone: var\(--pb-muted\);/);
  });

  it("keeps the three shapes under forced colours", () => {
    const forced = /@media \(forced-colors: active\)\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    expect(forced).toMatch(/\.pb-lamp\[data-state="on"\][\s\S]*?background: CanvasText/);
    expect(forced).toMatch(/\.pb-lamp\[data-state="none"\][\s\S]*?border-color: GrayText/);
  });
});
