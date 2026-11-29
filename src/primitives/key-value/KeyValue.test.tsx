import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KeyValue } from "./KeyValue";
import css from "./KeyValue.css?raw";

describe("KeyValue", () => {
  it("draws each row as a term and its definition, in order", () => {
    const { container } = render(
      <KeyValue
        rows={[
          { key: "Interval", value: "30 s" },
          { key: "Batch", value: 256 },
        ]}
      />,
    );
    const list = container.querySelector("dl");
    expect(list).toHaveClass("pb-key-value");
    expect([...container.querySelectorAll("dt")].map((dt) => dt.textContent)).toEqual(["Interval", "Batch"]);
    expect([...container.querySelectorAll("dd")].map((dd) => dd.textContent)).toEqual(["30 s", "256"]);
    // Each pair is wrapped in a div, which a <dl> allows, so a row can carry its tone.
    for (const row of container.querySelectorAll("dl > div")) {
      expect(row.children[0]?.tagName).toBe("DT");
      expect(row.children[1]?.tagName).toBe("DD");
    }
  });

  it("takes any content as a value", () => {
    render(<KeyValue rows={[{ key: "Node", value: <a href="#node">ingest</a> }]} />);
    expect(screen.getByRole("link", { name: "ingest" })).toBeInTheDocument();
  });

  it("puts a row's tone on the row and its title on the key", () => {
    const { container } = render(
      <KeyValue
        rows={[
          { key: "Synced", value: "no", tone: "err", title: "Needs an access token" },
          { key: "Seen", value: "yes" },
          { key: "Odd", value: "?", tone: "unheard-of" },
        ]}
      />,
    );
    const rows = container.querySelectorAll(".pb-key-value-row");
    expect(rows[0]).toHaveAttribute("data-tone", "err");
    expect(rows[1]).not.toHaveAttribute("data-tone");
    expect(rows[2]).toHaveAttribute("data-tone", "unheard-of");
    expect(screen.getByText("Synced")).toHaveAttribute("title", "Needs an access token");
  });

  it("keeps two rows with the same key", () => {
    const { container } = render(
      <KeyValue
        rows={[
          { key: "Port", value: "left" },
          { key: "Port", value: "right" },
        ]}
      />,
    );
    expect(container.querySelectorAll("dd")).toHaveLength(2);
  });

  it("is named by its label", () => {
    render(<KeyValue label="Service" rows={[{ key: "Interval", value: "30 s" }]} />);
    expect(within(screen.getByLabelText("Service")).getByText("30 s")).toBeInTheDocument();
  });

  it("draws an empty list for no rows", () => {
    const { container } = render(<KeyValue rows={[]} />);
    expect(container.querySelector("dl")?.children).toHaveLength(0);
  });

  it("adds a dot before a toned value, hidden from screen readers, and none to a plain one", () => {
    const { container } = render(
      <KeyValue
        rows={[
          { key: "Synced", value: "no", tone: "err" },
          { key: "Interval", value: "30 s" },
        ]}
      />,
    );
    const values = container.querySelectorAll("dd");
    expect(values[0]?.querySelector(".pb-key-value-dot")).toHaveAttribute("aria-hidden", "true");
    expect(values[0]).toHaveTextContent(/^no$/);
    expect(values[1]?.querySelector(".pb-key-value-dot")).toBeNull();
  });

  it("keeps the dot under forced colours", () => {
    const forced =
      /@media \(forced-colors: active\)\s*\{([\s\S]*?)\n\}/.exec(css.replace(/\/\*[\s\S]*?\*\//g, ""))?.[1] ?? "";
    expect(forced).toMatch(/\.pb-key-value-dot \{[^}]*background: CanvasText/);
  });

  it("draws a value muted for a tone it does not know: any tone is muted until one it knows wins", () => {
    render(<KeyValue rows={[{ key: "Odd", value: "?", tone: "unheard-of" }]} />);
    expect(screen.getByText("?").parentElement).toHaveAttribute("data-tone", "unheard-of");
    const tones = new Set([...css.matchAll(/data-tone="([^"]+)"/g)].map((match) => match[1]));
    expect([...tones].sort()).toEqual(["accent", "err", "muted", "off", "ok", "quiet", "warn"]);
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(plain).toMatch(/\.pb-key-value-row\[data-tone\] dd \{\s*color: var\(--pb-muted\);/);
    expect(plain.indexOf(".pb-key-value-row[data-tone] dd {")).toBeLessThan(plain.indexOf('[data-tone="ok"]'));
  });

  it("adds a row's aside as a second definition after its value, and marks the list", () => {
    const { container } = render(
      <KeyValue
        rows={[
          { key: "Dropped", value: "12", aside: "+3", tone: "warn" },
          { key: "Cycles", value: "4096" },
        ]}
      />,
    );
    expect(container.querySelector("dl")).toHaveAttribute("data-aside");
    const rows = container.querySelectorAll(".pb-key-value-row");
    expect([...(rows[0]?.children ?? [])].map((cell) => cell.tagName)).toEqual(["DT", "DD", "DD"]);
    expect(rows[0]?.children[2]).toHaveClass("pb-key-value-aside");
    expect(rows[0]?.children[2]).toHaveTextContent(/^\+3$/);
    expect(rows[1]?.children).toHaveLength(2);
  });

  it("leaves rows without an aside as they were", () => {
    const { container } = render(<KeyValue rows={[{ key: "Cycles", value: "4096" }]} />);
    expect(container.querySelector("dl")).not.toHaveAttribute("data-aside");
    expect(container.querySelector(".pb-key-value-aside")).toBeNull();
    expect(container.querySelector("dt")).not.toHaveAttribute("data-font");
  });

  it("sets a key in the code face", () => {
    render(<KeyValue rows={[{ key: "odd_name", value: "1", keyFont: "code" }]} />);
    expect(screen.getByText("odd_name")).toHaveAttribute("data-font", "code");
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).toMatch(
      /dt\[data-font="code"\] \{\s*font-family: var\(--pb-font-code\);/,
    );
  });

  it("places each cell in its column while any row has an aside, and keeps a tone off the aside", () => {
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(plain).toMatch(
      /\.pb-key-value\[data-aside\] \{\s*grid-template-columns: max-content minmax\(0, 1fr\) max-content;/,
    );
    expect(plain).toMatch(/\.pb-key-value\[data-aside\] dt \{\s*grid-column: 1;/);
    expect(plain).toMatch(
      /\.pb-key-value \.pb-key-value-row > \.pb-key-value-aside \{\s*grid-column: 3;[^}]*color: var\(--pb-muted\);/,
    );
  });
});
