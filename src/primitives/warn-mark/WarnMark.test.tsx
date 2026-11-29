import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WarnMark } from "./WarnMark";
import css from "./WarnMark.css?raw";

describe("WarnMark", () => {
  it("shows the warning icon to the eye and its words to screen readers", () => {
    const { container } = render(<WarnMark label="retries rose in the last minute" />);
    const mark = container.querySelector(".pb-warn-mark");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(mark?.querySelector("svg.pb-warning-glyph")).not.toBeNull();
    expect(mark).toHaveTextContent("");
    expect(screen.getByText("retries rose in the last minute")).toHaveClass("pb-warn-mark-text");
  });

  it("adds its class to the mark's own", () => {
    const { container } = render(<WarnMark label="rose" className="mine" />);
    expect(container.querySelector(".pb-warn-mark")).toHaveClass("pb-warn-mark", "mine");
  });

  it("puts its title on the mark, and none unless given", () => {
    const { container, rerender } = render(<WarnMark label="rose" />);
    expect(container.querySelector(".pb-warn-mark")).not.toHaveAttribute("title");
    rerender(<WarnMark label="rose" title="Rose in the last minute" />);
    expect(container.querySelector(".pb-warn-mark")).toHaveAttribute("title", "Rose in the last minute");
  });

  it("draws in the warning tone, outlined, and in the system's text colour under forced colours", () => {
    expect(css).toMatch(/\.pb-warn-mark \{[^}]*color: var\(--pb-warn\);/);
    expect(css).not.toMatch(/background|fill/);
    expect(css).toMatch(
      /forced-colors: active\)\s*\{\s*\.pb-warn-mark\s*\{\s*forced-color-adjust: none;\s*color: CanvasText;/,
    );
  });
});
