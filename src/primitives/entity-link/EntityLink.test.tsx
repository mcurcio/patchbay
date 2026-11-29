import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { NodeGlyph } from "../../icons";
import { EntityLink } from "./EntityLink";
import css from "./EntityLink.css?raw";

const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("EntityLink", () => {
  it("is a button named by the thing's name", () => {
    render(<EntityLink>first</EntityLink>);
    const link = screen.getByRole("button", { name: "first" });
    expect(link).toHaveAttribute("type", "button");
    expect(link).toHaveClass("pb-entity-link");
    expect(link).toHaveAttribute("data-font", "ui");
  });

  it("asks to select the thing on a press, Enter and Space", async () => {
    const onSelect = vi.fn();
    render(<EntityLink onSelect={onSelect}>first</EntityLink>);
    await userEvent.click(screen.getByRole("button"));
    screen.getByRole("button").focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onSelect).toHaveBeenCalledTimes(3);
  });

  it("leaves a press its onClick prevented alone", async () => {
    const onSelect = vi.fn();
    render(
      <EntityLink
        onSelect={onSelect}
        onClick={(event) => {
          event.preventDefault();
        }}
      >
        first
      </EntityLink>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("takes no press while disabled", async () => {
    const onSelect = vi.fn();
    render(
      <EntityLink onSelect={onSelect} disabled>
        gone
      </EntityLink>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("hides its glyph from screen readers, so the name alone names it", () => {
    render(<EntityLink icon={<NodeGlyph />}>first</EntityLink>);
    expect(screen.getByRole("button")).toHaveAccessibleName("first");
    expect(document.querySelector(".pb-entity-link-icon")).toHaveAttribute("aria-hidden", "true");
  });

  it("sets its face and passes native props and the ref", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <EntityLink ref={ref} font="code" title="Go to it" className="mine">
        first:out
      </EntityLink>,
    );
    const link = screen.getByRole("button");
    expect(ref.current).toBe(link);
    expect(link).toHaveAttribute("data-font", "code");
    expect(link).toHaveAttribute("title", "Go to it");
    expect(link).toHaveClass("pb-entity-link", "mine");
  });

  it("grows its hit area, not its drawing, on touch", () => {
    expect(plain).toMatch(
      /@media \(hover: none\) and \(pointer: coarse\) \{\s*\.pb-entity-link::before \{[^}]*block-size: var\(--pb-touch-target\);/,
    );
  });

  it("draws in the system's link colour under forced colours", () => {
    expect(plain).toMatch(/@media \(forced-colors: active\) \{\s*\.pb-entity-link \{\s*color: LinkText;/);
  });
});
