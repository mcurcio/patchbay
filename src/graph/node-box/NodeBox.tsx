// A node's box (docs/graph.md#nodebox): the body of an app's own React Flow node type, a header (title, subtitle, a
// change's badge and a status slot), a line saying why the node is silent, a callout row for a value the person must
// act on (with a CopyButton when the app gives the text to copy), its ports as PortRows, its readings as
// MeterRows below every port, a row of controls, and a footer. Its
// sizes come from the --pb-node-* tokens, the same values as the geometry constants an app lays its nodes out with
// (nodeBoxSize), so a rendered box is the size the layout made room for.
import { useNodeId, useUpdateNodeInternals } from "@xyflow/react";
import { type ComponentPropsWithoutRef, type CSSProperties, type ReactNode, useEffect, useId, useRef } from "react";
import { Badge, CopyButton, defaultCopyButtonLabels } from "../../primitives";
import { MeterRow, type MeterRowProps } from "../meter-row";
import { PortRow, type PortRowProps } from "../port-row";
import type { NodePorts } from "./geometry";
import "./NodeBox.css";

/** A box's stripe down its start edge: an open enum, and one it does not know is drawn in `--pb-line-strong`. */
export type NodeBoxTone = "ok" | "warn" | "err" | "quiet" | "off" | "accent" | "muted" | (string & {});

/** An edit not yet applied: an open enum, and one it does not know is a plain border with its own string as the word. */
export type NodeBoxChange = "added" | "removed" | "renamed" | "changed" | (string & {});

/**
 * The box's own words, each replaceable: the change badge's word for each known change, and the callout's copy
 * button's words (`CopyButton`'s, optional here so a full set of the change words alone stays a whole set).
 */
export interface NodeBoxLabels {
  added: string;
  removed: string;
  renamed: string;
  changed: string;
  /** The callout's copy button's name and tooltip: "Copy". */
  copy?: string;
  /** Said once the callout's text is copied: "Copied". */
  copied?: string;
  /** Said when the clipboard refused and the callout's text is selected instead. */
  copySelected?: string;
  /** Said when the clipboard refused and nothing could be selected. */
  copyRefused?: string;
}

export const defaultNodeBoxLabels: Required<NodeBoxLabels> = {
  added: "added",
  removed: "removed",
  renamed: "renamed",
  changed: "changed",
  copy: defaultCopyButtonLabels.copy,
  copied: defaultCopyButtonLabels.copied,
  copySelected: defaultCopyButtonLabels.selected,
  copyRefused: defaultCopyButtonLabels.refused,
};

/** One port of a box: a `PortRow`'s props without `side`, which `NodeBox` sets. */
export type PortSpec = Omit<PortRowProps, "side">;

/** One row of readings: a `MeterRow`'s props. */
export type MeterRowSpec = MeterRowProps;

export type NodeBoxProps = Omit<ComponentPropsWithoutRef<"div">, "title" | "children" | "role"> & {
  /**
   * The node's name, one line in `--pb-text-lg` cut with an ellipsis; a string is also its tooltip, so a cut one can
   * be read whole. Names the box's group.
   */
  title: ReactNode;
  /** The second header line, muted: the node's type. One line cut with an ellipsis; a string is also its tooltip. */
  subtitle?: ReactNode;
  /** The stripe down the box's start edge, in the tone's colour; none, or one it does not know, in `--pb-line-strong`. */
  tone?: NodeBoxTone;
  /** A dashed border, the stripe hatched and the words muted. Drawing only: whether its ports connect is the app's. */
  disabled?: boolean;
  /** The border in `--pb-err` and the header on `--pb-err-soft`; the reason goes in `line`. */
  failed?: boolean;
  /** An edit not yet applied: a 2 px border in its tone and a badge with its word; `removed` strikes the title. */
  change?: NodeBoxChange;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<NodeBoxLabels>;
  /** A slot at the header's end (a `Pill`). */
  status?: ReactNode;
  /** One row under the header saying why the node is silent; a string is also its tooltip. */
  line?: ReactNode;
  /**
   * A slot: a banner row under the line for a value the person must act on (a code to type elsewhere), `NODE_CALLOUT`
   * high, one line cut with an ellipsis; a string is also its tooltip. Pressing, dragging and keys in it are its own.
   */
  callout?: ReactNode;
  /** The text the callout's copy button copies; given, a `CopyButton` sits at the callout's end. */
  calloutCopy?: string;
  /** The input ports, keyed by `id`. */
  inputs?: readonly PortSpec[];
  /** The output ports, keyed by `id`. */
  outputs?: readonly PortSpec[];
  /** `stacked` (the default: the inputs' rows, then the outputs') or `side-by-side` (two columns). */
  ports?: NodePorts;
  /** Rows of readings (a `MeterRow` each), keyed by `id`: after every port row, before the footer. */
  meters?: readonly MeterRowSpec[];
  /**
   * A slot: one row of small controls (`Knob`s, a `Switch`) after every row and before the footer, `NODE_CONTROLS`
   * high. Pressing, dragging and keys in it are its own, never the canvas's (React Flow's `nodrag`, `nopan`, `nokey`).
   */
  controls?: ReactNode;
  /** A slot: one row at the foot (badges). */
  footer?: ReactNode;
  /** Selected, from React Flow's `NodeProps`: a 2 px outline in the accent. */
  selected?: boolean;
  /** Its width in px; `NODE_WIDTH` by default. */
  width?: number;
};

const knownChanges: readonly string[] = ["added", "removed", "renamed", "changed"];

/** Draws a node's box; render it inside a React Flow node. */
export function NodeBox({
  title,
  subtitle,
  tone,
  disabled = false,
  failed = false,
  change,
  labels,
  status,
  line,
  callout,
  calloutCopy,
  inputs = [],
  outputs = [],
  ports = "stacked",
  meters = [],
  controls,
  footer,
  selected = false,
  width,
  className,
  style,
  ...rest
}: NodeBoxProps) {
  const titleId = useId();
  const calloutText = useRef<HTMLSpanElement>(null);
  const layout = ports === "side-by-side" ? "side-by-side" : "stacked";
  usePortsMeasured(inputs, outputs, layout);

  const words = { ...defaultNodeBoxLabels, ...labels };
  const changeWord =
    change === undefined
      ? undefined
      : knownChanges.includes(change)
        ? words[change as "added" | "removed" | "renamed" | "changed"]
        : change;
  const hasPorts = inputs.length > 0 || outputs.length > 0;
  const hasRows = hasPorts || meters.length > 0;
  const inputRows = inputs.map((port) => <PortRow key={port.id} {...port} side="input" />);
  const outputRows = outputs.map((port) => <PortRow key={port.id} {...port} side="output" />);
  const meterRows = meters.map((meter) => <MeterRow key={meter.id} {...meter} />);

  return (
    <div
      {...rest}
      className={className === undefined ? "pb-node-box" : `pb-node-box ${className}`}
      role="group"
      aria-labelledby={titleId}
      data-tone={tone}
      data-change={change}
      data-disabled={disabled ? "" : undefined}
      data-failed={failed ? "" : undefined}
      data-selected={selected ? "" : undefined}
      style={width === undefined ? style : ({ ...style, width: `${width}px` } satisfies CSSProperties)}
    >
      <div className="pb-node-header">
        <div className="pb-node-heading">
          <span id={titleId} className="pb-node-title" title={typeof title === "string" ? title : undefined}>
            {title}
          </span>
          {subtitle !== undefined && (
            <span className="pb-node-subtitle" title={typeof subtitle === "string" ? subtitle : undefined}>
              {subtitle}
            </span>
          )}
        </div>
        {changeWord !== undefined && (
          <Badge tone={change ?? ""} className="pb-node-change">
            {changeWord}
          </Badge>
        )}
        {status !== undefined && <div className="pb-node-status">{status}</div>}
      </div>
      {line !== undefined && (
        <div className="pb-node-line" title={typeof line === "string" ? line : undefined}>
          {line}
        </div>
      )}
      {callout !== undefined && (
        <div className="pb-node-callout nodrag nopan nokey">
          <span
            ref={calloutText}
            className="pb-node-callout-text"
            title={typeof callout === "string" ? callout : undefined}
          >
            {callout}
          </span>
          {calloutCopy !== undefined && (
            <CopyButton
              className="pb-node-callout-copy"
              size="sm"
              text={calloutCopy}
              target={calloutText}
              labels={{
                copy: words.copy,
                copied: words.copied,
                selected: words.copySelected,
                refused: words.copyRefused,
              }}
            />
          )}
        </div>
      )}
      {hasRows &&
        (layout === "side-by-side" ? (
          <div className="pb-node-ports" data-ports="side-by-side">
            {hasPorts && (
              <>
                <div className="pb-node-column" data-side="input">
                  {inputRows}
                </div>
                <div className="pb-node-column" data-side="output">
                  {outputRows}
                </div>
              </>
            )}
            {meterRows}
          </div>
        ) : (
          <div className="pb-node-ports" data-ports="stacked">
            {inputRows}
            {outputRows}
            {meterRows}
          </div>
        ))}
      {controls !== undefined && <div className="pb-node-controls nodrag nopan nokey">{controls}</div>}
      {footer !== undefined && <div className="pb-node-footer">{footer}</div>}
    </div>
  );
}

/**
 * Asks React Flow to measure the node's handles again when its ordered port ids or their layout change, so a handle
 * added or moved is where a wire meets it. React Flow measures a node's handles itself when the node first renders.
 */
function usePortsMeasured(inputs: readonly PortSpec[], outputs: readonly PortSpec[], layout: string) {
  const nodeId = useNodeId();
  const updateNodeInternals = useUpdateNodeInternals();
  const key = JSON.stringify([layout, inputs.map((port) => port.id), outputs.map((port) => port.id)]);
  const measured = useRef(key);
  useEffect(() => {
    if (measured.current === key) return;
    measured.current = key;
    if (nodeId !== null) updateNodeInternals(nodeId);
  }, [key, nodeId, updateNodeInternals]);
}
