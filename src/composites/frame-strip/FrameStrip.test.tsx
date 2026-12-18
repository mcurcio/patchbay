import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { FrameStrip, frameStripLevel } from "./FrameStrip";
import css from "./FrameStrip.css?raw";

const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");

function cells(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(".pb-frame-strip-cell"));
}

describe("FrameStrip", () => {
  it("is a figure named by what it shows, its frames an image that says their count and span", () => {
    render(<FrameStrip label="Output 1" frames={["#f00", 0.5, null, 1]} start={0} end={2} />);
    const figure = screen.getByRole("figure", { name: "Output 1" });
    expect(figure).toHaveClass("pb-frame-strip");
    expect(figure).toHaveAttribute("data-status", "frames");
    expect(screen.getByRole("img", { name: "4 frames from 0 to 2" })).toBeInTheDocument();
  });

  it("draws a colour as itself, a number by its level, and anything else as no value", () => {
    const { container } = render(
      <FrameStrip frames={["rgb(255, 0, 0)", 0.25, 2, -1, null, Number.NaN, " "]} start={0} end={7} />,
    );
    const drawn = cells(container);
    expect(drawn.map((cell) => cell.dataset["kind"])).toEqual([
      "color",
      "level",
      "level",
      "level",
      "none",
      "none",
      "none",
    ]);
    expect(drawn[0]?.style.getPropertyValue("--pb-frame-color")).toBe("rgb(255, 0, 0)");
    expect(drawn.slice(1, 4).map((cell) => cell.style.getPropertyValue("--pb-frame-level"))).toEqual([
      "0.25",
      "1",
      "0",
    ]);
    expect(drawn[4]?.getAttribute("style")).toBeNull();
  });

  it("says each frame's time and value in its tooltip, the frames evenly spaced over the span", () => {
    const { container } = render(<FrameStrip frames={["#0a0", 0.333, null, 1]} start={10} end={12} />);
    expect(cells(container).map((cell) => cell.title)).toEqual(["10: #0a0", "10.5: 0.33", "11: no value", "11.5: 1"]);
  });

  it("maps a number between min and max", () => {
    const { container } = render(<FrameStrip frames={[-60, -30, 0]} min={-60} max={0} start={0} end={3} />);
    expect(cells(container).map((cell) => cell.style.getPropertyValue("--pb-frame-level"))).toEqual(["0", "0.5", "1"]);
    expect(frameStripLevel(5, 2, 2)).toBe(1);
    expect(frameStripLevel(1, 2, 2)).toBe(0);
    expect(frameStripLevel(0.5)).toBe(0.5);
  });

  it("labels the axis's two ends, in the app's words when given", () => {
    const { container, rerender } = render(<FrameStrip frames={[1, 0]} start={0} end={1.5} />);
    const axis = () =>
      Array.from(container.querySelectorAll(".pb-frame-strip-axis span")).map((end) => end.textContent);
    expect(axis()).toEqual(["0", "1.5"]);
    expect(container.querySelector(".pb-frame-strip-axis")).toHaveAttribute("aria-hidden", "true");
    rerender(
      <FrameStrip
        frames={[1, 0]}
        start={0}
        end={1.5}
        labels={{
          time: (time) => `${time.toFixed(1)} s`,
          summary: (count, from, to) => `${String(count)}: ${from}–${to}`,
        }}
      />,
    );
    expect(axis()).toEqual(["0.0 s", "1.5 s"]);
    expect(screen.getByRole("img", { name: "2: 0.0 s–1.5 s" })).toBeInTheDocument();
  });

  it("captions itself", () => {
    render(<FrameStrip frames={[1]} start={0} end={1} caption="The last second" />);
    expect(screen.getByText("The last second").tagName).toBe("FIGCAPTION");
  });

  it("says why when there are no frames", () => {
    const { container } = render(<FrameStrip frames={[]} start={0} end={1} />);
    expect(screen.getByRole("figure")).toHaveAttribute("data-status", "empty");
    expect(screen.getByText("No frames")).toBeInTheDocument();
    expect(cells(container)).toEqual([]);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("is unavailable with a reason, in place of any frames", () => {
    const { container } = render(<FrameStrip frames={[1, 0]} start={0} end={1} reason="Not running" />);
    expect(screen.getByRole("figure")).toHaveAttribute("data-status", "unavailable");
    expect(screen.getByText("Not running")).toHaveClass("pb-frame-strip-reason");
    expect(cells(container)).toEqual([]);
  });

  it("takes its own words", () => {
    render(<FrameStrip frames={[]} start={0} end={1} labels={{ name: "Verlauf", empty: "Keine Daten" }} />);
    expect(screen.getByRole("figure", { name: "Verlauf" })).toHaveTextContent("Keine Daten");
  });

  it("passes native props and the ref to its root", () => {
    const ref = createRef<HTMLElement>();
    render(<FrameStrip ref={ref} id="f" className="mine" frames={[1]} start={0} end={1} />);
    expect(ref.current).toBe(screen.getByRole("figure"));
    expect(ref.current).toHaveAttribute("id", "f");
    expect(ref.current).toHaveClass("pb-frame-strip", "mine");
  });

  it("keeps a colour frame's own colour under forced colours, and animates nothing", () => {
    expect(plain).toMatch(/forced-colors: active[\s\S]*\[data-kind="color"\] \{\s*forced-color-adjust: none;/);
    // A level is an ordinary mark, CanvasText at its strength; Highlight is the selection's (U74).
    expect(plain).toMatch(/\[data-kind="level"\] \{[^}]*background: CanvasText;[^}]*opacity: var\(--pb-frame-level\);/);
    expect(plain).not.toMatch(/Highlight/);
    expect(plain).not.toMatch(/animation|transition/);
  });
});
