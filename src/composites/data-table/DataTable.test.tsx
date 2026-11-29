import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { DataTable, type DataTableColumn } from "./DataTable";
import css from "./DataTable.css?raw";

const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");

type Item = { name: string; count: number; state: string };
const items: Item[] = [
  { name: "first", count: 3, state: "on" },
  { name: "second", count: 12, state: "off" },
];
const columns: DataTableColumn<Item>[] = [
  { key: "name", header: "Name" },
  { key: "count", header: "Count", align: "end" },
  { key: "state", header: "State", cell: (row) => <strong>{row.state.toUpperCase()}</strong> },
];
const key = (row: Item) => row.name;

describe("DataTable", () => {
  it("is a table named by its caption, in a region it also names", () => {
    render(<DataTable caption="Items" columns={columns} rows={items} rowKey={key} />);
    const table = screen.getByRole("table", { name: "Items" });
    expect(screen.getByRole("region", { name: "Items" })).toContainElement(table);
  });

  it("heads each column and, by default, each row with its first column", () => {
    render(<DataTable caption="Items" columns={columns} rows={items} rowKey={key} />);
    expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Name", "Count", "State"]);
    const rowHeaders = screen.getAllByRole("rowheader");
    expect(rowHeaders.map((cell) => cell.textContent)).toEqual(["first", "second"]);
    expect(rowHeaders[0]).toHaveAttribute("scope", "row");
  });

  it("takes another column, or none, as the row headers", () => {
    const { rerender } = render(
      <DataTable caption="Items" columns={columns} rows={items} rowKey={key} rowHeader="state" />,
    );
    expect(screen.getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual(["ON", "OFF"]);
    rerender(<DataTable caption="Items" columns={columns} rows={items} rowKey={key} rowHeader={null} />);
    expect(screen.queryAllByRole("rowheader")).toHaveLength(0);
  });

  it("draws a column's cells with its renderer, else the row's field", () => {
    render(<DataTable caption="Items" columns={columns} rows={items} rowKey={key} />);
    const row = screen.getAllByRole("row")[1];
    if (row === undefined) throw new Error("no row");
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["3", "ON"]);
  });

  it("shows nothing for a field that is not a string or a number", () => {
    render(
      <DataTable
        caption="Odd"
        columns={[
          { key: "a", header: "A" },
          { key: "b", header: "B" },
        ]}
        rows={[{ a: "x", b: { nested: true } }]}
        rowKey={() => "one"}
      />,
    );
    expect(screen.getAllByRole("cell")[0]).toBeEmptyDOMElement();
  });

  it("marks muted rows and aligns by column", () => {
    render(
      <DataTable caption="Items" columns={columns} rows={items} rowKey={key} muted={(row) => row.state === "off"} />,
    );
    const [, first, second] = screen.getAllByRole("row");
    expect(first).not.toHaveAttribute("data-muted");
    expect(second).toHaveAttribute("data-muted");
    expect(screen.getByRole("columnheader", { name: "Count" })).toHaveAttribute("data-align", "end");
  });

  it("draws one line across every column when there are no rows, from its labels", () => {
    const { rerender } = render(<DataTable caption="Items" columns={columns} rows={[]} rowKey={key} />);
    expect(screen.getByRole("cell", { name: "Nothing to show" })).toHaveAttribute("colspan", "3");
    rerender(<DataTable caption="Items" columns={columns} rows={[]} rowKey={key} labels={{ empty: "No items yet" }} />);
    expect(screen.getByText("No items yet")).toBeInTheDocument();
  });

  it("keeps a hidden caption for screen readers", () => {
    render(<DataTable caption="Items" captionHidden columns={columns} rows={items} rowKey={key} />);
    expect(screen.getByRole("table", { name: "Items" })).toBeInTheDocument();
    expect(document.querySelector("caption")).toHaveAttribute("data-hidden");
    expect(plain).toMatch(/\.pb-data-table-caption\[data-hidden\] \{[^}]*clip-path: inset\(50%\);/);
  });

  it("is no tab stop while it fits", () => {
    render(<DataTable caption="Items" columns={columns} rows={items} rowKey={key} />);
    expect(screen.getByRole("region")).not.toHaveAttribute("tabindex");
  });

  it("passes native props, its class, its size and the ref to the box", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <DataTable
        ref={ref}
        caption="Items"
        columns={columns}
        rows={items}
        rowKey={key}
        className="mine"
        size="sm"
        aria-label="Other name"
      />,
    );
    const region = screen.getByRole("region", { name: "Other name" });
    expect(ref.current).toBe(region);
    expect(region).toHaveClass("pb-data-table", "mine");
    expect(region).toHaveAttribute("data-size", "sm");
  });

  it("sticks the header row to the top and the first column to the inline start", () => {
    expect(plain).toMatch(/\.pb-data-table thead th \{\s*position: sticky;\s*inset-block-start: 0;/);
    expect(plain).toMatch(/\.pb-data-table tr > :first-child \{\s*position: sticky;\s*inset-inline-start: 0;/);
    expect(plain).not.toMatch(/\b(left|right|margin-left|margin-right|padding-left|padding-right)\s*:/);
  });
});
