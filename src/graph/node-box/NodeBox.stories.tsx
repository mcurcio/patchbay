import type { Meta, StoryObj } from "@storybook/react-vite";
import "@xyflow/react/dist/style.css";
import { type Edge, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState } from "@xyflow/react";
import { expect, waitFor } from "storybook/test";
import type { LiveSubscribe } from "../../hooks";
import { useState } from "react";
import { Badge, Button, Knob, type KnobProps, Pill, Switch } from "../../primitives";
import { type BoxNode, StoryCanvas, storyNodeTypes } from "../../test/story-canvas";
import { tokenColor } from "../../test/token-color";
import { underTouch } from "../../test/touch-rules";
import { Lamp } from "../lamp";
import { Meter } from "../meter";
import { ReductionMeter } from "../reduction-meter";
import { NODE_HEADER, nodeBoxSize } from "./geometry";
import { NodeBox, type NodeBoxProps, type PortSpec } from "./NodeBox";

/** A level that stays put, for a meter in a port's trailing slot. */
function steady(peakDb: number, rmsDb: number) {
  const value = [10 ** (peakDb / 20), 10 ** (rmsDb / 20)] as const;
  const subscribe: LiveSubscribe = () => () => undefined;
  return { subscribe, read: () => value };
}

/** A reading that stays put, for a row of readings. */
function held<T>(value: T) {
  const subscribe: LiveSubscribe = () => () => undefined;
  return { subscribe, read: () => value };
}

/** A knob whose value the story holds, as an app does. */
function HeldKnob(props: Omit<KnobProps, "onChange">) {
  const [value, setValue] = useState(props.value);
  return <Knob {...props} value={value} onChange={setValue} onCancel={setValue} />;
}

/** A switch whose state the story holds. */
function HeldSwitch({ label, checked }: { label: string; checked: boolean }) {
  const [on, setOn] = useState(checked);
  return <Switch aria-label={label} checked={on} onChange={setOn} />;
}

/** A row of controls: three knobs and a switch. */
const controlsRow = (
  <>
    <HeldKnob
      label="level"
      value={-6}
      min={-60}
      max={12}
      taper="db"
      decimals={1}
      unit="dB"
      minIsSilence
      resetValue={0}
    />
    <HeldKnob label="mix" value={0.5} resetValue={0.5} />
    <HeldKnob label="width" value={1} min={0} max={2} decimals={2} />
    <HeldSwitch label="hold" checked={false} />
  </>
);

/** A processing node with a row of controls under its ports. */
const controlsNode: BoxNode["data"] = {
  title: "Stage 1",
  subtitle: "processor",
  tone: "ok",
  inputs: [{ id: "in", label: "in" }],
  outputs: [{ id: "out", label: "out" }],
  controls: controlsRow,
  footer: <Badge tone="muted">idle</Badge>,
};

const node = (id: string, x: number, y: number, data: BoxNode["data"], selected = false): BoxNode => ({
  id,
  type: "box",
  position: { x, y },
  data,
  selected,
});

/** The level node: a source with two metered outputs, a status and a footer of facts. */
const levelNode: BoxNode["data"] = {
  title: "Tone 1",
  subtitle: "oscillator",
  tone: "ok",
  status: <Pill tone="ok" label="running" />,
  outputs: [
    { id: "left", label: "left", trailing: <Meter {...steady(-9, -15)} label="left level" /> },
    { id: "right", label: "right", trailing: <Meter {...steady(-12, -18)} label="right level" /> },
  ],
  footer: (
    <>
      <Badge tone="muted">48 kHz</Badge>
      <Badge tone="muted">2 ch</Badge>
    </>
  ),
};

/** The staged-edit node: typed ports side by side, added but not yet applied, drawn while a wire is dragged. */
const stagedNode: BoxNode["data"] = {
  title: "mix-2",
  subtitle: "mixer",
  change: "added",
  ports: "side-by-side",
  inputs: [
    { id: "in", label: "in", typeLabel: "audio", hint: "ok" },
    {
      id: "side",
      label: "side",
      typeLabel: "control",
      hint: "no",
      reason: "Takes control, not audio",
      problem: "Nothing drives it",
    },
  ],
  outputs: [{ id: "out", label: "out", typeLabel: "audio" }],
};

/** The reading node: three inputs, one output, and two rows of readings below every port, one with no reading. */
const readingNode: BoxNode["data"] = {
  title: "squeeze-1",
  subtitle: "reducer",
  tone: "ok",
  inputs: [
    { id: "a", label: "a" },
    { id: "b", label: "b" },
    { id: "key", label: "key" },
  ],
  outputs: [{ id: "out", label: "out", trailing: <Meter {...steady(-6, -12)} label="out level" /> }],
  meters: [
    {
      id: "reduction",
      label: "reduction",
      trailing: <ReductionMeter {...held(6)} label="reduction" />,
    },
    { id: "open", label: "open", trailing: <Lamp {...held(true)} label="open" /> },
    { id: "held", label: "held", muted: true, trailing: <Lamp {...held(null)} label="held" /> },
  ],
};

/** A node waiting on the person: a code to enter elsewhere, in the callout, with its copy button. */
const calloutNode: BoxNode["data"] = {
  title: "link-1",
  subtitle: "link",
  tone: "accent",
  status: <Pill tone="accent" label="pairing" pulse />,
  line: "Waiting to be paired",
  callout: (
    <>
      Enter <code style={{ fontFamily: "var(--pb-font-code)" }}>4821-7093</code> on the other device
    </>
  ),
  calloutCopy: "4821-7093",
  outputs: [{ id: "out", label: "out" }],
};

/** Gives the page a clipboard that takes a write (kept here) or refuses it, so no story needs a permission. */
function stubClipboard(accepts: boolean): { written: string[] } {
  const written: string[] = [];
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: (text: string) => {
        if (!accepts) return Promise.reject(new DOMException("refused", "NotAllowedError"));
        written.push(text);
        return Promise.resolve();
      },
    },
  });
  return { written };
}

const meta = {
  title: "Graph/NodeBox",
  component: NodeBox,
  args: { title: "node-1" },
  argTypes: {
    tone: { control: "select", options: ["ok", "warn", "err", "quiet", "off", "accent", "muted", "sparkly"] },
    change: { control: "select", options: [undefined, "added", "removed", "renamed", "changed", "moved"] },
    ports: { control: "inline-radio", options: ["stacked", "side-by-side"] },
    status: { control: false },
    footer: { control: false },
    inputs: { control: false },
    outputs: { control: false },
    meters: { control: false },
  },
  render: ({ selected, ...args }) => <StoryCanvas nodes={[node("n", 0, 0, args, selected)]} />,
} satisfies Meta<typeof NodeBox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A level node: a status pill, two outputs with a meter each, and a footer of badges. */
export const LevelNode: Story = {
  args: levelNode,
  play: async ({ canvas }) => {
    const box = await canvas.findByRole("group", { name: "Tone 1" });
    await expect(canvas.getAllByRole("img")).toHaveLength(2);
    await expect(box.querySelectorAll(".react-flow__handle.source")).toHaveLength(2);
  },
};

/** A staged edit: added and not yet applied, typed ports side by side, one refusing the wire being dragged. */
export const StagedEdit: Story = {
  args: stagedNode,
  play: async ({ canvas }) => {
    const box = await canvas.findByRole("group", { name: "mix-2" });
    await expect(canvas.getByText("added")).toHaveClass("pb-badge");
    await expect(box.querySelector('[data-handleid="in"]')).toHaveAttribute("data-hint", "ok");
    await expect(box.querySelector('[data-handleid="side"]')).toHaveAttribute("title", "Takes control, not audio");
  },
};

/** Rows of readings below every port row, after the outputs, before the footer: a reduction bar and two lamps. */
export const Meters: Story = {
  args: readingNode,
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole("group", { name: "squeeze-1" });
    const ports = canvasElement.querySelector(".pb-node-ports");
    const kinds = [...(ports?.children ?? [])].map((row) => row.className);
    await expect(kinds).toEqual([
      "pb-port-row",
      "pb-port-row",
      "pb-port-row",
      "pb-port-row",
      "pb-meter-row",
      "pb-meter-row",
      "pb-meter-row",
    ]);
    await expect(canvas.getByRole("img", { name: "open: on" })).toBeInTheDocument();
    await expect(canvas.getByRole("img", { name: "held: no reading" })).toBeInTheDocument();
  },
};

/** Side by side: the rows of readings below both columns, each the box's width. */
export const MetersSideBySide: Story = {
  args: { ...readingNode, ports: "side-by-side" },
  play: async ({ canvasElement }) => {
    const box = await waitFor(() => {
      const found = canvasElement.querySelector<HTMLElement>(".pb-node-box");
      if (found === null) throw new Error("no node yet");
      return found;
    });
    const columns = [...box.querySelectorAll(".pb-node-column")].map((column) => column.getBoundingClientRect());
    const lowest = Math.max(...columns.map((column) => column.bottom));
    for (const row of box.querySelectorAll(".pb-meter-row")) {
      const rect = row.getBoundingClientRect();
      await expect(rect.top).toBeGreaterThanOrEqual(lowest);
      await expect(rect.width).toBe(box.offsetWidth);
    }
  },
};

/**
 * Words too long for the box: the title, in the large text over the small subtitle, and a port's label each cut with an
 * ellipsis and readable whole in its tooltip, the header still its fixed height.
 */
export const LongWords: Story = {
  args: {
    title: "Main hall ceiling speakers, north side",
    subtitle: "hall-north · a mixer of eight inputs into two outputs",
    inputs: [{ id: "in", label: "Line input from the second stage's desk", typeLabel: "in1" }],
  },
  play: async ({ canvas }) => {
    const box = await canvas.findByRole("group", { name: "Main hall ceiling speakers, north side" });
    const header = box.querySelector<HTMLElement>(".pb-node-header");
    await expect(header?.offsetHeight).toBe(NODE_HEADER);
    for (const selector of [".pb-node-title", ".pb-node-subtitle", ".pb-port-label"]) {
      const words = box.querySelector<HTMLElement>(selector);
      if (words === null) throw new Error(`no ${selector}`);
      await expect(words.scrollWidth).toBeGreaterThan(words.clientWidth);
    }
    await expect(canvas.getByText("Main hall ceiling speakers, north side")).toHaveAttribute(
      "title",
      "Main hall ceiling speakers, north side",
    );
    await expect(canvas.getByText("hall-north · a mixer of eight inputs into two outputs")).toHaveAttribute(
      "title",
      "hall-north · a mixer of eight inputs into two outputs",
    );
    const size = (selector: string) => Number.parseFloat(getComputedStyle(box.querySelector(selector) ?? box).fontSize);
    await expect(size(".pb-node-title")).toBeGreaterThan(size(".pb-node-subtitle") + 2);
    await expect(size(".pb-node-title")).toBeGreaterThan(size(".pb-port-row") + 2);
  },
};

/** A tone it does not know: its stripe in line-strong. */
export const UnknownTone: Story = {
  render: () => (
    <StoryCanvas height={160} nodes={[node("n", 0, 0, { title: "node-1", subtitle: "tone", tone: "sparkly" })]} />
  ),
  play: async ({ canvasElement }) => {
    const box = await waitFor(() => {
      const found = canvasElement.querySelector(".pb-node-box");
      if (found === null) throw new Error("no node yet");
      return found;
    });
    await expect(box).toHaveAttribute("data-tone", "sparkly");
    await expect(getComputedStyle(box, "::before").backgroundColor).toBe(tokenColor(canvasElement, "line-strong"));
  },
};

/** Every tone's stripe, and one it does not know in --pb-line-strong. */
export const Tones: Story = {
  render: () => (
    <StoryCanvas
      height={420}
      nodes={["ok", "warn", "err", "quiet", "off", "accent", "muted", "sparkly"].map((tone, index) =>
        node(tone, (index % 4) * 200, Math.floor(index / 4) * 90, { title: tone, subtitle: "tone", tone, width: 180 }),
      )}
    />
  ),
};

/** Each change not yet applied, and one it does not know, drawn by its own word. */
export const Changes: Story = {
  render: () => (
    <StoryCanvas
      height={420}
      nodes={["added", "removed", "renamed", "changed", "moved"].map((change, index) =>
        node(change, (index % 3) * 260, Math.floor(index / 3) * 90, {
          title: `node-${index + 1}`,
          subtitle: "filter",
          change,
        }),
      )}
    />
  ),
  play: async ({ canvas }) => {
    for (const word of ["added", "removed", "renamed", "changed", "moved"]) {
      await expect(canvas.getByText(word)).toHaveClass("pb-badge");
    }
  },
};

/** The change's words are the app's, through `labels`. */
export const Labels: Story = {
  args: { title: "gain", subtitle: "filter", change: "removed", labels: { removed: "to delete" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("to delete")).toHaveClass("pb-badge");
  },
};

/** Disabled: a dashed border, the stripe hatched, the words muted. */
export const Disabled: Story = { args: { ...levelNode, disabled: true, status: <Pill tone="off" label="off" /> } };

/** Failed: the border in the error tone, the header on its soft surface, and why in the line. */
export const Failed: Story = {
  args: {
    ...levelNode,
    tone: "err",
    failed: true,
    line: "The device went away",
    status: <Pill tone="err" label="failed" />,
  },
};

/** Failed and disabled: both looks. */
export const FailedAndDisabled: Story = {
  args: { ...levelNode, tone: "err", failed: true, disabled: true, line: "The device went away" },
};

/** Selected: a 2 px outline in the accent. */
export const Selected: Story = { args: { ...levelNode, selected: true } };

/** A line saying why the node is silent, cut with an ellipsis, the whole of it in the tooltip. */
export const Line: Story = {
  args: { ...levelNode, tone: "warn", line: "Waiting for the upstream source to start sending a signal" },
};

/**
 * A callout: a banner row under the line for a value the person must act on, between accent rules, with a copy button
 * at its end; a press copies the value without moving the node, and says Copied.
 */
export const Callout: Story = {
  args: calloutNode,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const clipboard = stubClipboard(true);
    const box = await canvas.findByRole("group", { name: "link-1" });
    const row = box.querySelector<HTMLElement>(".pb-node-callout");
    if (row === null) throw new Error("no callout");
    await expect(row.offsetHeight).toBe(36);
    await expect(getComputedStyle(row).borderTopColor).toBe(tokenColor(canvasElement, "accent"));
    await expect(box.offsetHeight).toBe(
      nodeBoxSize({ inputs: 0, outputs: 1, ports: "stacked", line: true, callout: true, footer: false }).height,
    );
    const flowNode = canvasElement.querySelector<HTMLElement>('[data-id="n"]');
    const before = flowNode?.style.transform;
    await userEvent.click(canvas.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(clipboard.written).toEqual(["4821-7093"]));
    await expect(canvasElement.querySelector(".pb-copy-button-announce")).toHaveTextContent("Copied");
    await expect(flowNode?.style.transform).toBe(before);
  },
};

/** The callout under the example harbor brand in dark. */
export const CalloutHarborDark: Story = { ...Callout, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light. */
export const CalloutEmberLight: Story = { ...Callout, globals: { brand: "ember", theme: "light" } };

/** The clipboard refuses: the callout's words are selected instead, to copy with the keyboard. */
export const CalloutRefused: Story = {
  args: calloutNode,
  play: async ({ canvas, userEvent }) => {
    stubClipboard(false);
    await userEvent.click(await canvas.findByRole("button", { name: "Copy" }));
    await waitFor(() => expect(window.getSelection()?.toString()).toBe("Enter 4821-7093 on the other device"));
  },
};

/** On touch the copy button is a full 36 px target, the row's height, and the box keeps its size. */
export const CalloutTouch: Story = {
  args: calloutNode,
  play: async ({ canvas }) => {
    const box = await canvas.findByRole("group", { name: "link-1" });
    const height = box.offsetHeight;
    await underTouch(async () => {
      const button = canvas.getByRole("button", { name: "Copy" }).getBoundingClientRect();
      const row = box.querySelector(".pb-node-callout")?.getBoundingClientRect();
      await expect(button.height).toBeGreaterThanOrEqual(36);
      await expect(button.top).toBeGreaterThanOrEqual(row?.top ?? 0);
      await expect(button.bottom).toBeLessThanOrEqual(row?.bottom ?? 0);
      await expect(box.offsetHeight).toBe(height);
    });
  },
};

/**
 * In right-to-left text (React Flow's canvas lays itself out left to right, so the app sets `dir` on the box) the copy
 * button sits at the callout's inline end, on the left.
 */
export const CalloutRightToLeft: Story = {
  args: { ...calloutNode, dir: "rtl" },
  play: async ({ canvas }) => {
    const box = await canvas.findByRole("group", { name: "link-1" });
    const button = canvas.getByRole("button", { name: "Copy" }).getBoundingClientRect();
    const text = box.querySelector(".pb-node-callout-text")?.getBoundingClientRect();
    await expect(button.right <= (text?.left ?? 0)).toBe(true);
  },
};

/** A layout it does not know is stacked. */
export const UnknownLayout: Story = { args: { ...stagedNode, ports: "diagonal" } };

/** A wider box, by the width prop. */
export const Wide: Story = { args: { ...levelNode, width: 320 } };

/**
 * The keyboard: React Flow's node wrapper takes the focus and the box shows it; the box adds no tab stop, and leaves
 * React Flow's keys alone, so Enter selects the node and an arrow key moves it.
 */
export const Keyboard: Story = {
  args: { ...stagedNode },
  play: async ({ canvas, userEvent }) => {
    const box = await canvas.findByRole("group", { name: "mix-2" });
    await userEvent.tab();
    const wrapper = box.parentElement;
    await expect(document.activeElement).toBe(wrapper);
    await expect(getComputedStyle(box).outlineStyle).toBe("solid");
    await expect(box.querySelectorAll("[tabindex], a, button, input, select, textarea")).toHaveLength(0);
    const before = wrapper?.style.transform;
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(wrapper).toHaveClass("selected"));
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(wrapper?.style.transform).not.toBe(before));
  },
};

const noEdges: Edge[] = [];

/** A port added at run time: NodeBox asks React Flow to measure the node again, so a wire to it is drawn. */
function GrowingPortsDemo() {
  const outputs: PortSpec[] = [{ id: "main", label: "main" }];
  const [nodes, setNodes, onNodesChange] = useNodesState<BoxNode>([
    node("src", 0, 0, { title: "split-1", subtitle: "splitter", outputs }),
    node("dst", 320, 0, { title: "sink-1", subtitle: "output", inputs: [{ id: "in", label: "in" }] }),
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState(noEdges);
  const addPort = () => {
    setNodes((current) =>
      current.map((each) =>
        each.id === "src"
          ? { ...each, data: { ...each.data, outputs: [...outputs, { id: "aux", label: "aux" }] } }
          : each,
      ),
    );
    setEdges([{ id: "aux-in", source: "src", sourceHandle: "aux", target: "dst", targetHandle: "in" }]);
  };
  return (
    <div style={{ display: "grid", gap: "var(--pb-space-3)" }}>
      <Button onClick={addPort}>Add a port</Button>
      <ReactFlowProvider>
        <div style={{ width: "100%", height: "240px" }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={storyNodeTypes}
            defaultViewport={{ x: 24, y: 24, zoom: 1 }}
          />
        </div>
      </ReactFlowProvider>
    </div>
  );
}

export const GrowingPorts: Story = {
  render: () => <GrowingPortsDemo />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add a port" }));
    await waitFor(() => expect(canvasElement.querySelector('[data-id="aux-in"] path')).not.toBeNull());
  },
};

/**
 * A row of controls under the ports: the knobs and the switch are the row's, so a drag on a knob turns it and leaves
 * the node where it is, and its keys (an arrow, Delete as its reset) never move or delete the node.
 */
export const Controls: Story = {
  render: () => <StoryCanvas height={280} nodes={[node("stage", 24, 24, controlsNode, true)]} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const level = await canvas.findByRole("slider", { name: "level" });
    const row = canvasElement.querySelector(".pb-node-controls");
    await expect(row).toHaveClass("nodrag", "nopan", "nokey");
    const flowNode = canvasElement.querySelector<HTMLElement>('[data-id="stage"]');
    if (flowNode === null || row === null) throw new Error("no node");
    const before = flowNode.style.transform;
    const dial = level.closest(".pb-knob")?.querySelector(".pb-knob-body");
    if (dial === null || dial === undefined) throw new Error("no dial");
    const box = dial.getBoundingClientRect();
    const at = (type: string, clientY: number) =>
      dial.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          button: 0,
          buttons: 1,
          pointerId: 1,
          isPrimary: true,
          clientX: box.left + box.width / 2,
          clientY,
        }),
      );
    at("pointerdown", box.top + box.height / 2);
    at("pointermove", box.top + box.height / 2 - 30);
    at("pointerup", box.top + box.height / 2 - 30);
    await waitFor(() => expect(level).not.toHaveAttribute("aria-valuetext", "-6.0 dB"));
    await expect(flowNode.style.transform).toBe(before);
    level.focus();
    await userEvent.keyboard("{ArrowLeft}{Delete}");
    await expect(level).toHaveAttribute("aria-valuetext", "0.0 dB");
    await expect(flowNode.style.transform).toBe(before);
    await expect(canvasElement.querySelector('[data-id="stage"]')).not.toBeNull();
    await userEvent.click(canvas.getByRole("switch", { name: "hold" }));
    await expect(canvas.getByRole("switch", { name: "hold" })).toBeChecked();
  },
};

/** Shapes whose rendered size is checked against nodeBoxSize, the formula layout code uses. */
const measured: { id: string; data: BoxNode["data"] }[] = [
  { id: "bare", data: { title: "bare" } },
  { id: "level", data: levelNode },
  { id: "staged", data: stagedNode },
  { id: "reading", data: readingNode },
  { id: "controls", data: controlsNode },
  { id: "callout", data: calloutNode },
  { id: "controlsOnly", data: { title: "dial-2", subtitle: "control", controls: controlsRow } },
  { id: "readingSide", data: { ...readingNode, ports: "side-by-side", footer: <Badge tone="muted">idle</Badge> } },
  {
    id: "readingsOnly",
    data: {
      title: "probe-1",
      subtitle: "reader",
      meters: [{ id: "on", label: "on", trailing: <Lamp {...held(false)} label="on" /> }],
    },
  },
  {
    id: "stacked",
    data: {
      title: "route-3",
      subtitle: "router",
      line: "No input yet",
      inputs: [
        { id: "a", label: "a" },
        { id: "b", label: "b" },
      ],
      outputs: [{ id: "out", label: "out" }],
      footer: <Badge tone="muted">idle</Badge>,
      width: 200,
    },
  },
  {
    id: "everyRow",
    data: {
      ...calloutNode,
      inputs: readingNode.inputs,
      ports: "side-by-side",
      meters: readingNode.meters,
      controls: controlsRow,
      footer: <Badge tone="muted">idle</Badge>,
      width: 280,
    },
  },
];

function shapeOf(
  data: Pick<
    NodeBoxProps,
    "inputs" | "outputs" | "ports" | "meters" | "line" | "callout" | "controls" | "footer" | "width"
  >,
) {
  return {
    inputs: data.inputs?.length ?? 0,
    outputs: data.outputs?.length ?? 0,
    ports: data.ports ?? "stacked",
    meters: data.meters?.length ?? 0,
    line: data.line !== undefined,
    callout: data.callout !== undefined,
    controls: data.controls !== undefined,
    footer: data.footer !== undefined,
    width: data.width,
  };
}

/**
 * A level node, a staged edit, reading nodes (stacked, side by side, and rows of readings with no ports), nodes with a
 * controls row (under ports, and alone), a bare box, a stacked one with a line and a footer, and one with every row at
 * once (line, callout, ports side by side, readings, controls and footer), each measured.
 */
export const All: Story = {
  render: () => (
    <StoryCanvas
      height={1080}
      nodes={measured.map(({ id, data }, index) => node(id, (index % 2) * 300, Math.floor(index / 2) * 260, data))}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const { id, data } of measured) {
      const box = canvasElement.querySelector<HTMLElement>(`[data-id="${id}"] .pb-node-box`);
      if (box === null) throw new Error(`no box for ${id}`);
      const size = nodeBoxSize(shapeOf(data));
      await expect({ id, width: box.offsetWidth, height: box.offsetHeight }).toEqual({ id, ...size });
    }
  },
};

/** The same set under the example harbor brand in dark: the sizes hold, since a brand may not change them. */
export const AllHarborDark: Story = { ...All, globals: { brand: "harbor", theme: "dark" } };

/** And under the example ember brand in light, whose text is a point larger. */
export const AllEmberLight: Story = { ...All, globals: { brand: "ember", theme: "light" } };
