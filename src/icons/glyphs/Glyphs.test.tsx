// The icon set: docs/icons.md lists exactly the layer's exports, each row's Lucide icon is the one it draws, and every
// icon draws on the glyph grid (the 16 px box, a 1.75 px stroke whatever the box, round caps, the current colour),
// hidden unless named, with the app's class and ref.
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import iconsDoc from "../../../docs/icons.md?raw";
import * as icons from "..";
import type { IconGlyphProps } from "..";

type IconComponent = (props: IconGlyphProps) => React.JSX.Element;

/** The set's rows in docs/icons.md: each glyph's name and the Lucide icon it draws. */
const documented = [...iconsDoc.matchAll(/^\| `(\w+Glyph)` \| `([\w-]+)` \|/gm)].map((m) => ({
  name: m[1] ?? "",
  lucide: m[2] ?? "",
}));

const exported = Object.entries(icons as unknown as Record<string, IconComponent>);

describe("the icon set", () => {
  it("is listed in docs/icons.md exactly as the layer exports it, once each", () => {
    const names = documented.map((row) => row.name);
    expect(new Set(names).size).toBe(names.length);
    expect([...names].sort()).toEqual(exported.map(([name]) => name).sort());
    expect(new Set(documented.map((row) => row.lucide)).size).toBe(documented.length);
    expect(documented.length).toBeGreaterThanOrEqual(120);
  });

  it("draws the Lucide icon each row names", () => {
    for (const { name, lucide } of documented) {
      const Icon = (icons as unknown as Record<string, IconComponent>)[name];
      expect(Icon, name).toBeDefined();
      if (Icon === undefined) continue;
      const svg = render(<Icon />).container.querySelector("svg");
      expect(svg, name).toHaveClass(`lucide-${lucide}`);
      expect(svg?.querySelector("path, circle, rect, line, polyline, polygon, ellipse"), name).not.toBeNull();
    }
  });

  it("draws every icon on the glyph grid, hidden, with the app's class", () => {
    for (const [name, Icon] of exported) {
      const svg = render(<Icon className="mine" />).container.querySelector("svg");
      expect(svg, name).toHaveAttribute("width", "16");
      expect(svg, name).toHaveAttribute("height", "16");
      expect(svg, name).toHaveAttribute("viewBox", "0 0 24 24");
      // 1.75 px on the screen, whatever the box: each shape's stroke does not scale with the viewBox.
      expect(svg, name).toHaveAttribute("stroke-width", "1.75");
      for (const shape of svg?.children ?? []) {
        if (shape.tagName.toLowerCase() !== "title")
          expect(shape, name).toHaveAttribute("vector-effect", "non-scaling-stroke");
      }
      expect(svg, name).toHaveAttribute("stroke", "currentColor");
      expect(svg, name).toHaveAttribute("stroke-linecap", "round");
      expect(svg, name).toHaveAttribute("stroke-linejoin", "round");
      expect(svg, name).toHaveAttribute("fill", "none");
      expect(svg, name).toHaveAttribute("aria-hidden", "true");
      expect(svg, name).toHaveAttribute("focusable", "false");
      expect(svg, name).not.toHaveAttribute("role");
      expect(svg, name).toHaveClass(
        "pb-icon",
        `pb-${name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`,
        "mine",
      );
    }
  });

  it("is an image named by its title, which is also its tooltip", () => {
    render(<icons.WarningGlyph title="Out of date" />);
    const image = screen.getByRole("img", { name: "Out of date" });
    expect(image).not.toHaveAttribute("aria-hidden");
    expect(image.querySelector("title")).toHaveTextContent("Out of date");
  });

  it("is an image named by aria-label, without a tooltip", () => {
    render(<icons.PendingGlyph aria-label="Waiting" />);
    const image = screen.getByRole("img", { name: "Waiting" });
    expect(image).not.toHaveAttribute("aria-hidden");
    expect(image.querySelector("title")).toBeNull();
  });

  it("passes native props and its ref through", () => {
    const ref = createRef<SVGSVGElement>();
    render(<icons.SearchGlyph ref={ref} data-testid="search" />);
    expect(ref.current).toBe(screen.getByTestId("search"));
    expect(icons.SearchGlyph.displayName).toBe("SearchGlyph");
    expect(render(<icons.ZoomInGlyph />).container.querySelector("svg")).toHaveClass("pb-zoom-in-glyph");
  });
});
