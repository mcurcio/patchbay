import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import { tokenColor } from "../../test/token-color";
import { Badge, Button, EntityLink, SectionTitle } from "../../primitives";
import { DataTable, type DataTableColumn, type DataTableProps } from "./DataTable";

type Item = { name: string; kind: string; count: number; rate: number; state: "on" | "off" };

const items: Item[] = [
  { name: "first", kind: "filter", count: 3, rate: 0.5, state: "on" },
  { name: "second", kind: "source", count: 12, rate: 1.25, state: "off" },
  { name: "third", kind: "filter", count: 7, rate: 2, state: "on" },
];

const columns: DataTableColumn<Item>[] = [
  { key: "name", header: "Name" },
  { key: "kind", header: "Kind" },
  { key: "count", header: "Count", align: "end" },
  { key: "rate", header: "Rate", align: "end", cell: (row) => `${row.rate.toFixed(2)} /s` },
];

/** Many rows and columns, so the box scrolls both ways. */
const wide: Item[] = Array.from({ length: 24 }, (_, index) => ({
  name: `item ${String(index + 1)}`,
  kind: index % 2 === 0 ? "filter" : "source",
  count: index * 3,
  rate: index / 4,
  state: index % 5 === 0 ? "off" : "on",
}));
const wideColumns: DataTableColumn<Item>[] = [
  ...columns,
  ...Array.from({ length: 6 }, (_, index) => ({
    key: `extra${String(index)}`,
    header: `Extra ${String(index + 1)}`,
    align: "end",
    cell: (row: Item) => String(row.count + index),
  })),
];

function Table(props: Omit<DataTableProps<Item>, "rowKey"> & { rowKey?: DataTableProps<Item>["rowKey"] }) {
  return <DataTable<Item> rowKey={(row) => row.name} {...props} />;
}

const meta = {
  title: "Composites/DataTable",
  component: Table,
  args: { caption: "Items", columns, rows: items },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A caption, column headers, and each row headed by its first column; numbers at the end. */
export const Default: Story = {
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Items" });
    await expect(canvas.getAllByRole("columnheader")).toHaveLength(4);
    await expect(canvas.getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual([
      "first",
      "second",
      "third",
    ]);
    await expect(canvas.getByText("1.25 /s")).toBeVisible();
    await expect(getComputedStyle(canvas.getByText("12")).textAlign).toBe("end");
    await expect(getComputedStyle(canvas.getByRole("columnheader", { name: "Count" })).textAlign).toBe("end");
    // A table that fits adds no tab stop.
    await expect(table.closest(".pb-data-table")).not.toHaveAttribute("tabindex");
  },
};

/** A wide, long table in a small box: the header row stays at the top and the first column at the start. */
export const Scrolling: Story = {
  args: { rows: wide, columns: wideColumns, style: { maxBlockSize: 240, maxInlineSize: 420 } },
  play: async ({ canvas, canvasElement }) => {
    const box = canvasElement.querySelector<HTMLElement>(".pb-data-table");
    if (box === null) throw new Error("no box");
    await expect(box).toHaveAttribute("tabindex", "0");
    box.scrollTo({ top: 200, left: 200 });
    await new Promise((done) => requestAnimationFrame(done));
    const frame = box.getBoundingClientRect();
    const header = canvas.getByRole("columnheader", { name: "Kind" }).getBoundingClientRect();
    await expect(header.top).toBeCloseTo(frame.top + 1, 0);
    const rowHeader = canvas.getByRole("rowheader", { name: "item 10" }).getBoundingClientRect();
    await expect(rowHeader.left).toBeCloseTo(frame.left + 1, 0);
    // The corner stays over both.
    const corner = canvas.getByRole("columnheader", { name: "Name" }).getBoundingClientRect();
    await expect(corner.top).toBeCloseTo(frame.top + 1, 0);
    await expect(corner.left).toBeCloseTo(frame.left + 1, 0);
  },
};

/** While it overflows the box is a tab stop, so the browser's arrow keys scroll it; its ring sits inside. */
export const Keyboard: Story = {
  args: { rows: wide, columns: wideColumns, style: { maxBlockSize: 200, maxInlineSize: 420 } },
  play: async ({ canvasElement, userEvent }) => {
    const box = canvasElement.querySelector<HTMLElement>(".pb-data-table");
    if (box === null) throw new Error("no box");
    await userEvent.tab();
    await expect(box).toHaveFocus();
    await expect(getComputedStyle(box).outlineWidth).toBe("2px");
    await expect(getComputedStyle(box).outlineOffset).toBe("-2px");
  },
};

/** Rows that are there but not in use are drawn in muted words. */
export const MutedRows: Story = {
  args: { muted: (row: Item) => row.state === "off" },
  play: async ({ canvas, canvasElement }) => {
    const row = canvas.getByRole("rowheader", { name: "second" }).closest("tr");
    if (row === null) throw new Error("no row");
    await expect(row).toHaveAttribute("data-muted");
    await expect(getComputedStyle(canvas.getByText("source")).color).toBe(tokenColor(canvasElement, "muted"));
    const on = canvas.getByRole("rowheader", { name: "first" });
    await expect(getComputedStyle(on).color).toBe(tokenColor(canvasElement, "text"));
  },
};

/** Cells drawn by their columns: a reference to another thing, a badge, an action. Each control is in the Tab order. */
export const CustomCells: Story = {
  args: {
    columns: [
      { key: "name", header: "Name", cell: (row: Item) => <EntityLink onSelect={fn()}>{row.name}</EntityLink> },
      {
        key: "state",
        header: "State",
        cell: (row: Item) => <Badge tone={row.state === "on" ? "ok" : "off"}>{row.state}</Badge>,
      },
      { key: "count", header: "Count", align: "end" },
      {
        key: "act",
        header: "Action",
        cell: (row: Item) => (
          <Button size="sm" aria-label={`Reset ${row.name}`}>
            Reset
          </Button>
        ),
      },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "first" })).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Reset first" })).toHaveFocus();
    await expect(canvas.getByRole("rowheader", { name: "second" })).toBeVisible();
  },
};

/** Compact rows, for a dense pane. */
export const Small: Story = {
  args: { size: "sm" },
  play: async ({ canvas }) => {
    const cell = canvas.getByRole("rowheader", { name: "first" });
    const space = getComputedStyle(cell).getPropertyValue("--pb-space-1").trim();
    await expect(getComputedStyle(cell).paddingTop).toBe(space);
  },
};

/** No rows: one line across every column. */
export const Empty: Story = {
  args: { rows: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("cell", { name: "Nothing to show" })).toHaveAttribute("colspan", "4");
  },
};

/** The caption kept for screen readers only, under a heading of the app's that says it. */
export const CaptionHidden: Story = {
  args: { captionHidden: true },
  render: (args) => (
    <div>
      <SectionTitle>Items</SectionTitle>
      <Table {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table", { name: "Items" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Items" })).toBeVisible();
  },
};

/** Right-to-left text: the first column at the right, stuck there while the box scrolls. */
export const RightToLeft: Story = {
  args: { rows: wide, columns: wideColumns, style: { maxBlockSize: 240, maxInlineSize: 420 } },
  render: (args) => (
    <div dir="rtl">
      <Table {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const box = canvasElement.querySelector<HTMLElement>(".pb-data-table");
    if (box === null) throw new Error("no box");
    const kind = canvas.getByRole("columnheader", { name: "Kind" }).getBoundingClientRect();
    const name = canvas.getByRole("columnheader", { name: "Name" }).getBoundingClientRect();
    await expect(kind.right).toBeLessThanOrEqual(name.left + 1);
    box.scrollTo({ left: -200 });
    await new Promise((done) => requestAnimationFrame(done));
    const frame = box.getBoundingClientRect();
    const rowHeader = canvas.getByRole("rowheader", { name: "item 1" }).getBoundingClientRect();
    await expect(rowHeader.right).toBeCloseTo(frame.right - 1, 0);
  },
};

/** Every look at once. */
export const All: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--pb-space-4)", maxInlineSize: 520 }}>
      <Table caption="Items" columns={columns} rows={items} muted={(row) => row.state === "off"} />
      <Table caption="Compact" columns={columns} rows={items} size="sm" />
      <Table caption="Nothing yet" columns={columns} rows={[]} />
      <Table caption="Scrolling" columns={wideColumns} rows={wide} style={{ maxBlockSize: 180 }} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("table")).toHaveLength(4);
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
