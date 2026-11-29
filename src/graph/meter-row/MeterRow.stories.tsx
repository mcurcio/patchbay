import type { Meta, StoryObj } from "@storybook/react-vite";
import "@xyflow/react/dist/style.css";
import { type Node, type NodeProps, ReactFlow, ReactFlowProvider } from "@xyflow/react";
import { expect } from "storybook/test";
import type { LiveSubscribe } from "../../hooks";
import { Lamp } from "../lamp";
import { Meter } from "../meter";
import { PortRow, type PortRowProps } from "../port-row";
import { ReductionMeter } from "../reduction-meter";
import { MeterRow, type MeterRowProps } from "./MeterRow";

const quiet: LiveSubscribe = () => () => undefined;
const reduction = (db: number | null, name: string) => (
  <ReductionMeter subscribe={quiet} read={() => db} label={name} />
);
const lamp = (on: boolean | null, name: string) => <Lamp subscribe={quiet} read={() => on} label={name} />;

/** An app's own card drawing port rows and rows of readings: a plain raised card, 220 px wide. */
type CardNode = Node<{ ports: PortRowProps[]; meters: MeterRowProps[] }, "card">;

function Card({ data }: NodeProps<CardNode>) {
  return (
    <div
      style={{
        width: "220px",
        paddingBlock: "var(--pb-space-3)",
        background: "var(--pb-raised)",
        border: "1px solid var(--pb-line)",
        borderRadius: "var(--pb-radius-box)",
      }}
    >
      {data.ports.map((port) => (
        <PortRow key={port.id} {...port} />
      ))}
      {data.meters.map((meter) => (
        <MeterRow key={meter.id} {...meter} />
      ))}
    </div>
  );
}

const nodeTypes = { card: Card };

function Canvas({
  ports = [],
  meters,
  height = 200,
}: {
  ports?: PortRowProps[];
  meters: MeterRowProps[];
  height?: number;
}) {
  return (
    <ReactFlowProvider>
      <div style={{ width: "100%", height: `${height}px` }}>
        <ReactFlow
          defaultNodes={[{ id: "card", type: "card", position: { x: 0, y: 0 }, data: { ports, meters } }]}
          nodeTypes={nodeTypes}
          defaultViewport={{ x: 24, y: 24, zoom: 1 }}
        />
      </div>
    </ReactFlowProvider>
  );
}

const meta = {
  title: "Graph/MeterRow",
  component: MeterRow,
  args: { id: "reduction", label: "reduction", trailing: reduction(6, "reduction") },
  argTypes: { trailing: { control: false } },
  render: (args) => <Canvas meters={[args]} height={100} />,
} satisfies Meta<typeof MeterRow>;

export default meta;
type Story = StoryObj<typeof meta>;

// React Flow draws a node hidden (visibility: hidden) until it has measured it, and a hidden element has no role to
// find, so a play that looks a row's reading up by role waits for the node to be shown (findByRole).

/** A reduction meter in its trailing slot. */
export const WithReduction: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByRole("img", { name: "reduction" })).toBeInTheDocument();
    await expect(canvasElement.querySelector(".pb-meter-row")).toHaveAttribute("data-meter-id", "reduction");
  },
};

/** A lamp in its trailing slot, at the slot's end. */
export const WithLamp: Story = {
  args: { id: "open", label: "open", trailing: lamp(true, "open") },
  play: async ({ canvas, canvasElement }) => {
    const shown = (await canvas.findByRole("img", { name: "open: on" })).getBoundingClientRect();
    const slot = canvasElement.querySelector(".pb-meter-row-trailing")?.getBoundingClientRect();
    if (slot === undefined) throw new Error("no slot");
    await expect(shown.right).toBeCloseTo(slot.right, 0);
  },
};

/** No reading: the label muted and the meter drawn empty. */
export const Muted: Story = {
  args: { muted: true, trailing: reduction(null, "reduction") },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".pb-meter-row")).toHaveAttribute("data-muted");
  },
};

/** A long label is cut with an ellipsis, the whole of it in the tooltip. */
export const LongLabel: Story = {
  args: { label: "a reading with a long name cut short" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".pb-meter-row")).toHaveAttribute(
      "title",
      "a reading with a long name cut short",
    );
  },
};

const ports: PortRowProps[] = [
  {
    id: "in",
    side: "input",
    label: "in",
    trailing: <Meter subscribe={quiet} read={() => [0.5, 0.25]} label="in level" />,
  },
  { id: "out", side: "output", label: "out" },
];

const meters: MeterRowProps[] = [
  { id: "r", label: "reduction", trailing: reduction(9, "reduction") },
  { id: "o", label: "open", trailing: lamp(false, "open") },
  { id: "n", label: "held", muted: true, trailing: lamp(null, "held") },
];

/**
 * Below port rows in one card: a row's label lines up with the input's name, and its trailing slot ends where the
 * input's does, so the reduction's full end meets the level meter's.
 */
export const All: Story = {
  render: () => <Canvas ports={ports} meters={meters} height={200} />,
  play: async ({ canvasElement }) => {
    const inputLabel = canvasElement.querySelector(".pb-port-label")?.getBoundingClientRect();
    const inputSlot = canvasElement.querySelector(".pb-port-trailing")?.getBoundingClientRect();
    const rows = [...canvasElement.querySelectorAll(".pb-meter-row")];
    await expect(rows).toHaveLength(3);
    for (const row of rows) {
      const label = row.querySelector(".pb-meter-row-label")?.getBoundingClientRect();
      const slot = row.querySelector(".pb-meter-row-trailing")?.getBoundingClientRect();
      if (inputLabel === undefined || inputSlot === undefined || label === undefined || slot === undefined) {
        throw new Error("no rows");
      }
      await expect(label.left).toBeCloseTo(inputLabel.left, 0);
      await expect(slot.right).toBeCloseTo(inputSlot.right, 0);
      await expect(row.getBoundingClientRect().height).toBe(22);
    }
    const level = canvasElement.querySelector(".pb-meter-track")?.getBoundingClientRect();
    const taken = canvasElement.querySelector(".pb-reduction-track")?.getBoundingClientRect();
    await expect(taken?.right).toBeCloseTo(level?.right ?? Number.NaN, 0);
  },
};

/** Right-to-left text: the label at the inline start, the right, the slot toward the left. */
export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" style={{ width: "220px", background: "var(--pb-raised)" }}>
      {meters.map((meter) => (
        <MeterRow key={meter.id} {...meter} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector(".pb-meter-row");
    const label = row?.querySelector(".pb-meter-row-label")?.getBoundingClientRect();
    const slot = row?.querySelector(".pb-meter-row-trailing")?.getBoundingClientRect();
    if (label === undefined || slot === undefined) throw new Error("no row");
    await expect(slot.right).toBeLessThanOrEqual(label.left);
  },
};

/** The same set under the example harbor brand in dark. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
