import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button";
import { ButtonGroup } from "./ButtonGroup";
import css from "./ButtonGroup.css?raw";

const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
const views = [
  { value: "list", label: "List" },
  { value: "grid", label: "Grid" },
  { value: "board", label: "Board" },
];

describe("ButtonGroup", () => {
  it("is a named toolbar of the app's buttons, one tab stop", () => {
    render(
      <ButtonGroup label="Run">
        <Button>Start</Button>
        <Button>Stop</Button>
      </ButtonGroup>,
    );
    const group = screen.getByRole("toolbar", { name: "Run" });
    expect(group).toHaveClass("pb-button-group");
    expect(group).toHaveAttribute("aria-orientation", "horizontal");
    const [start, stop] = screen.getAllByRole("button");
    expect(start).toHaveAttribute("tabindex", "0");
    expect(stop).toHaveAttribute("tabindex", "-1");
  });

  it("moves the focus with the arrows, Home and End, wrapping, and the stop with it", async () => {
    render(
      <ButtonGroup label="Run">
        <Button>Start</Button>
        <Button>Stop</Button>
        <Button>Restart</Button>
      </ButtonGroup>,
    );
    const [start, stop, restart] = screen.getAllByRole("button");
    await userEvent.tab();
    expect(start).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(stop).toHaveFocus();
    expect(stop).toHaveAttribute("tabindex", "0");
    expect(start).toHaveAttribute("tabindex", "-1");
    await userEvent.keyboard("{End}");
    expect(restart).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(start).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(restart).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(start).toHaveFocus();
  });

  it("moves with up and down when vertical", async () => {
    render(
      <ButtonGroup label="Run" orientation="vertical">
        <Button>Start</Button>
        <Button>Stop</Button>
      </ButtonGroup>,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "Stop" })).toHaveFocus();
  });

  it("draws options as pressed or not, and asks for a press on another", async () => {
    const onChange = vi.fn();
    render(<ButtonGroup label="View" options={views} value="grid" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Grid" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Board" }));
    await userEvent.click(screen.getByRole("button", { name: "Grid" }));
    expect(onChange.mock.calls).toEqual([["board"]]);
  });

  it("is controlled: a press changes nothing until the app passes the value", async () => {
    const { rerender } = render(<ButtonGroup label="View" options={views} value="list" />);
    await userEvent.click(screen.getByRole("button", { name: "Board" }));
    expect(screen.getByRole("button", { name: "Board" })).toHaveAttribute("aria-pressed", "false");
    rerender(<ButtonGroup label="View" options={views} value="board" />);
    expect(screen.getByRole("button", { name: "Board" })).toHaveAttribute("aria-pressed", "true");
  });

  it("gives the tab stop to the pressed option until another has had the focus", async () => {
    render(<ButtonGroup label="View" options={views} value="board" />);
    expect(screen.getByRole("button", { name: "Board" })).toHaveAttribute("tabindex", "0");
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Board" })).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("tabindex", "0");
  });

  it("arrows move the focus, never the choice", async () => {
    const onChange = vi.fn();
    render(<ButtonGroup label="View" options={views} value="list" onChange={onChange} />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenCalledWith("grid");
  });

  it("names a glyph option by its name, shows its title, and skips a disabled one", async () => {
    render(
      <ButtonGroup
        label="View"
        options={[
          { value: "a", label: "A", name: "First", title: "The first view" },
          { value: "b", label: "B", disabled: true },
          { value: "c", label: "C" },
        ]}
        value="a"
      />,
    );
    expect(screen.getByRole("button", { name: "First" })).toHaveAttribute("title", "The first view");
    expect(screen.getByRole("button", { name: "B" })).toBeDisabled();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "C" })).toHaveFocus();
  });

  it("sizes its options and ignores children when given options", () => {
    render(
      <ButtonGroup label="View" options={views} value="list" size="sm">
        <Button>Extra</Button>
      </ButtonGroup>,
    );
    expect(screen.queryByRole("button", { name: "Extra" })).toBeNull();
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("data-size", "sm");
  });

  it("passes its ref, class and handlers through", async () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    render(
      <ButtonGroup ref={ref} label="Run" className="mine" onKeyDown={onKeyDown}>
        <Button>Start</Button>
      </ButtonGroup>,
    );
    expect(ref.current).toBe(screen.getByRole("toolbar"));
    expect(ref.current).toHaveClass("pb-button-group", "mine");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(onKeyDown).toHaveBeenCalled();
  });

  it("keeps a pressed button's face when it is disabled, and its outline under forced colours", () => {
    expect(plain).toMatch(
      /\.pb-button-group > \.pb-button\[aria-pressed="true"\]:disabled \{\s*color: var\(--pb-accent\);\s*background: var\(--pb-sunken\);/,
    );
    const forced = /@media \(forced-colors: active\) \{([\s\S]*)\}\s*$/.exec(plain)?.[1] ?? "";
    expect(forced).toMatch(
      /\.pb-button\[aria-pressed="true"\]:not\(:focus-visible\) \{\s*outline: 2px solid Highlight;/,
    );
    expect(forced).toMatch(/\.pb-button\[aria-pressed="true"\]:disabled \{\s*color: GrayText;/);
  });

  it("rounds only the group's ends, with logical corners", () => {
    expect(plain).toMatch(/> \.pb-button \{\s*border-radius: 0;/);
    expect(plain).toMatch(/> \.pb-button:first-child \{\s*border-start-start-radius: var\(--pb-radius-control\);/);
    expect(plain).not.toMatch(/border-(top|bottom)-(left|right)-radius|margin-(left|right)/);
  });
});
