// A table of rows and columns (docs/components.md#tables): a native <table> with its caption, column headers and row
// headers, in a box that scrolls on its own both ways, its header row stuck to the box's top and its first column to
// the box's inline start, so a wide or long table keeps its headers in sight. Cells come from each column's renderer;
// a row the app marks muted is drawn in quieter words. The box is a tab stop while it overflows (Panel's rule), so the
// keyboard can scroll it; controls in cells are in the Tab order as anywhere. It does not sort or page: that is the
// app's, which passes the rows in the order and number to show.
import { useId, useRef, type ComponentPropsWithRef, type ReactNode } from "react";
import { useScrollFocus } from "../../primitives";
import "./DataTable.css";

/** Where a column's cells sit: start (the default), end (numbers), center; others draw at the start. */
export type DataTableAlign = "start" | "end" | "center" | (string & {});

/** md (the default) or sm, the compact one for dense tables; others draw as md. */
export type DataTableSize = "md" | "sm" | (string & {});

export type DataTableColumn<Row> = {
  /** The column's key, unique among the columns; also the row's field shown when it has no `cell`. */
  key: string;
  /** The column's header. */
  header: ReactNode;
  /** Draws the column's cell for a row; left out, the row's field at `key` (a string or a number) is shown. */
  cell?: (row: Row, index: number) => ReactNode;
  /** Where its header and cells sit. */
  align?: DataTableAlign;
};

/** Its own words. */
export interface DataTableLabels {
  /** The one line drawn in place of rows when there are none. */
  empty: string;
}

export const defaultDataTableLabels: DataTableLabels = { empty: "Nothing to show" };

export type DataTableProps<Row> = Omit<ComponentPropsWithRef<"div">, "children"> & {
  /** The table's caption, which also names it and its scroll box. */
  caption: ReactNode;
  /** Keeps the caption for screen readers only, when a heading beside the table already says it. */
  captionHidden?: boolean;
  /** The columns, in order; the first is stuck to the inline start while the box scrolls sideways. */
  columns: readonly DataTableColumn<Row>[];
  /** The rows, in the order shown. */
  rows: readonly Row[];
  /** A row's key, unique among the rows and kept across renders. */
  rowKey: (row: Row, index: number) => string;
  /** The column whose cells head their rows (row headers); the first column by default, null for none. */
  rowHeader?: string | null;
  /** Whether a row is drawn muted: one that is there but not in use. */
  muted?: (row: Row, index: number) => boolean;
  size?: DataTableSize;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<DataTableLabels>;
};

/** A row's field at `key`, when it is a string or a number. */
function field(row: unknown, key: string): ReactNode {
  if (typeof row !== "object" || row === null) return null;
  const value = (row as Record<string, unknown>)[key];
  return typeof value === "string" || typeof value === "number" ? value : null;
}

/** Draws rows and columns as a table with a caption and headers, in a box that scrolls with its headers stuck. */
export function DataTable<Row>({
  caption,
  captionHidden = false,
  columns,
  rows,
  rowKey,
  rowHeader,
  muted,
  size = "md",
  labels,
  className,
  ref,
  ...rest
}: DataTableProps<Row>) {
  const words = { ...defaultDataTableLabels, ...labels };
  const captionId = useId();
  const box = useRef<HTMLDivElement>(null);
  useScrollFocus(box);
  const headerKey = rowHeader === undefined ? columns[0]?.key : rowHeader;
  return (
    <div
      {...rest}
      ref={(element) => {
        box.current = element;
        if (typeof ref === "function") return ref(element);
        if (ref) ref.current = element;
        return undefined;
      }}
      role="region"
      aria-labelledby={rest["aria-labelledby"] ?? (rest["aria-label"] === undefined ? captionId : undefined)}
      className={className === undefined ? "pb-data-table" : `pb-data-table ${className}`}
      data-size={size}
    >
      <table className="pb-data-table-table">
        <caption id={captionId} className="pb-data-table-caption" data-hidden={captionHidden || undefined}>
          {caption}
        </caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" data-align={column.align}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr className="pb-data-table-empty">
              <td colSpan={Math.max(columns.length, 1)}>{words.empty}</td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={rowKey(row, index)} data-muted={muted?.(row, index) === true || undefined}>
                {columns.map((column) => {
                  const content = column.cell === undefined ? field(row, column.key) : column.cell(row, index);
                  return column.key === headerKey ? (
                    <th key={column.key} scope="row" data-align={column.align}>
                      {content}
                    </th>
                  ) : (
                    <td key={column.key} data-align={column.align}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
