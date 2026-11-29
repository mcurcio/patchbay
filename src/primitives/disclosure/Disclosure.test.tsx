import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Disclosure } from "./Disclosure";
import css from "./Disclosure.css?raw";

const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("Disclosure", () => {
  it("is a button named by its title, closed by default, its body hidden but mounted", () => {
    render(
      <Disclosure title="Advanced">
        <p>Body</p>
      </Disclosure>,
    );
    const button = screen.getByRole("button", { name: "Advanced" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("type", "button");
    const body = document.getElementById(button.getAttribute("aria-controls") ?? "");
    expect(body).toHaveTextContent("Body");
    expect(body).not.toBeVisible();
  });

  it("opens and closes on its own when uncontrolled, telling onOpen", async () => {
    const onOpen = vi.fn();
    render(
      <Disclosure title="Advanced" onOpen={onOpen}>
        Body
      </Disclosure>,
    );
    const button = screen.getByRole("button");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Body")).toBeVisible();
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(onOpen.mock.calls).toEqual([[true], [false]]);
  });

  it("starts open with defaultOpen", () => {
    render(
      <Disclosure title="Advanced" defaultOpen>
        Body
      </Disclosure>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Body")).toBeVisible();
  });

  it("is controlled by open: a press asks and changes nothing until the app passes it", async () => {
    const onOpen = vi.fn();
    const { rerender } = render(
      <Disclosure title="Advanced" open={false} onOpen={onOpen}>
        Body
      </Disclosure>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onOpen).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "false");
    rerender(
      <Disclosure title="Advanced" open onOpen={onOpen}>
        Body
      </Disclosure>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true");
  });

  it("turns by Enter and Space, as a button", async () => {
    render(<Disclosure title="Advanced">Body</Disclosure>);
    screen.getByRole("button").focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard(" ");
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "false");
  });

  it("wraps the button in a heading of its level, and none without one", () => {
    const { rerender } = render(<Disclosure title="Advanced" level={4} />);
    expect(screen.getByRole("heading", { level: 4, name: "Advanced" })).toContainElement(screen.getByRole("button"));
    rerender(<Disclosure title="Advanced" />);
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("puts its actions outside the button, so they keep their own names", () => {
    render(<Disclosure title="Advanced" actions={<button type="button">Reset</button>} />);
    expect(screen.getByRole("button", { name: "Advanced" })).not.toContainElement(
      screen.getByRole("button", { name: "Reset" }),
    );
  });

  it("draws the chevron from the icon set, hidden from screen readers", () => {
    const { container } = render(<Disclosure title="Advanced" />);
    const chevron = container.querySelector(".pb-disclosure-chevron");
    expect(chevron).toHaveClass("pb-icon");
    expect(chevron).toHaveAttribute("aria-hidden", "true");
  });

  it("passes native props and its class to the root", () => {
    const { container } = render(<Disclosure title="Advanced" className="mine" data-testid="root" />);
    expect(container.firstElementChild).toHaveClass("pb-disclosure", "mine");
    expect(screen.getByTestId("root")).toBe(container.firstElementChild);
  });

  it("mirrors the closed chevron right to left and turns it down while open", () => {
    expect(plain).toMatch(/\.pb-disclosure-chevron:dir\(rtl\) \{\s*transform: scaleX\(-1\);/);
    expect(plain).toMatch(/\[aria-expanded="true"\] > \.pb-disclosure-chevron \{\s*transform: rotate\(90deg\);/);
  });

  it("grows to a touch target on touch", () => {
    expect(plain).toMatch(
      /@media \(hover: none\) and \(pointer: coarse\) \{\s*\.pb-disclosure-button \{\s*min-height: var\(--pb-touch-target\);/,
    );
  });
});
