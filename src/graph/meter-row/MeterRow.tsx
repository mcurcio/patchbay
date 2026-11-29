// A row of a node box that is not a port (docs/graph.md#meterrow): no handle, the box's width, --pb-node-row high,
// its label toward the inline start where an input's name sits and a trailing slot laid out as PortRow's, for a
// ReductionMeter, a Lamp or a Meter. NodeBox draws its `meters` with it, below every port row; an app drawing a box of
// its own may use it alone.
import type { ReactNode } from "react";
import "./MeterRow.css";

export type MeterRowProps = {
  /** The row's own id, the app's: NodeBox keys its rows by it, and it is set as `data-meter-id`. */
  id: string;
  /** What the row reads; a string is also its tooltip. */
  label: ReactNode;
  /** A slot at the row's inline end, laid out as `PortRow`'s trailing slot (a `ReductionMeter`, a `Lamp`). */
  trailing?: ReactNode;
  /** The label in `--pb-muted`, as when the row has no reading. */
  muted?: boolean;
};

/** Draws one row of readings: its label and a trailing slot, with no handle. */
export function MeterRow({ id, label, trailing, muted = false }: MeterRowProps) {
  return (
    <div
      className="pb-meter-row"
      data-meter-id={id}
      data-muted={muted ? "" : undefined}
      title={typeof label === "string" ? label : undefined}
    >
      <span className="pb-meter-row-label">{label}</span>
      {trailing !== undefined && <span className="pb-meter-row-trailing">{trailing}</span>}
    </div>
  );
}
