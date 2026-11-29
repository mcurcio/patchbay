// MeterRow: its label and tooltip, the trailing slot, muted, no handle, and the stylesheet's rules (the row's height,
// the paddings and slots an input PortRow has, logical properties for right-to-left).
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MeterRow } from "./MeterRow";
import css from "./MeterRow.css?raw";
import portRowCss from "../port-row/PortRow.css?raw";

const row = (container: HTMLElement) => {
  const found = container.querySelector<HTMLElement>(".pb-meter-row");
  if (found === null) throw new Error("no row");
  return found;
};

/** The declarations of the first rule for exactly `selector`, comments stripped. */
function rule(text: string, selector: string): Map<string, string> {
  const plain = text.replace(/\/\*[\s\S]*?\*\//g, "");
  const escaped = selector.replace(/[.[\]"()]/g, "\\$&");
  const body = new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`).exec(plain)?.[1] ?? "";
  const found = new Map<string, string>();
  for (const declaration of body.split(";")) {
    const colon = declaration.indexOf(":");
    if (colon > 0) found.set(declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim());
  }
  return found;
}

describe("MeterRow", () => {
  it("draws its label, a string also its tooltip, and its id as data-meter-id", () => {
    const { container } = render(<MeterRow id="r" label="reduction" />);
    expect(row(container)).toHaveAttribute("data-meter-id", "r");
    expect(row(container)).toHaveAttribute("title", "reduction");
    expect(screen.getByText("reduction")).toHaveClass("pb-meter-row-label");
  });

  it("writes no tooltip for a label that is not a string", () => {
    const { container } = render(<MeterRow id="r" label={<b>reduction</b>} />);
    expect(row(container)).not.toHaveAttribute("title");
  });

  it("draws its trailing slot, and none without one", () => {
    const { container, rerender } = render(<MeterRow id="r" label="r" trailing={<span>bar</span>} />);
    expect(screen.getByText("bar").parentElement).toHaveClass("pb-meter-row-trailing");
    rerender(<MeterRow id="r" label="r" />);
    expect(container.querySelector(".pb-meter-row-trailing")).toBeNull();
  });

  it("marks muted", () => {
    const { container, rerender } = render(<MeterRow id="r" label="r" muted />);
    expect(row(container)).toHaveAttribute("data-muted");
    rerender(<MeterRow id="r" label="r" />);
    expect(row(container)).not.toHaveAttribute("data-muted");
  });

  it("has no handle and no tab stop", () => {
    const { container } = render(<MeterRow id="r" label="r" trailing={<span>bar</span>} />);
    expect(container.querySelector(".react-flow__handle")).toBeNull();
    expect(container.querySelectorAll("[tabindex], a, button, input, select, textarea")).toHaveLength(0);
  });
});

describe("MeterRow's stylesheet", () => {
  it("is a port row high", () => {
    expect(rule(css, ".pb-meter-row").get("height")).toBe("var(--pb-node-row)");
  });

  it("has an input PortRow's paddings, gap, type and trailing slot, so its label and slot line up with an input's", () => {
    const own = rule(css, ".pb-meter-row");
    const port = rule(portRowCss, ".pb-port-row");
    expect(own.get("padding-inline")).toBe("calc(var(--pb-node-handle) / 2 + var(--pb-space-3)) var(--pb-space-3)");
    expect(port.get("padding")).toBe("0 var(--pb-space-3) 0 calc(var(--pb-node-handle) / 2 + var(--pb-space-3))");
    for (const property of ["gap", "font-size", "line-height", "font-family"]) {
      expect(own.get(property)).toBe(port.get(property));
    }
    const trailing = rule(css, ".pb-meter-row-trailing");
    const portTrailing = rule(portRowCss, ".pb-port-trailing");
    expect(trailing).toEqual(portTrailing);
  });

  it("is laid out in logical properties alone, so right-to-left text mirrors it", () => {
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(plain).not.toMatch(/\b(left|right)\b/);
    expect(plain).not.toMatch(/padding(-left|-right)?:/);
  });

  it("mutes its words in --pb-muted and animates nothing", () => {
    expect(rule(css, ".pb-meter-row[data-muted]").get("color")).toBe("var(--pb-muted)");
    expect(css).not.toMatch(/\b(animation|transition)\s*:/);
  });
});
