# The graph layer

What patchbay has built of `/graph`, the parts an app draws its graph with. They keep the rules
every component keeps ([`components.md`](components.md#rules-every-component-keeps)); Storybook
shows every state of each under the base theme and the example brands, light and dark. The graph
stories draw three neutral node shapes: a level node (title "Tone 1", subtitle "oscillator", a `Pill`
status, outputs with a [`Meter`](#meter) each, a footer of badges), a staged-edit node (title
"mix-2", subtitle "mixer", `change: "added"`, typed ports side by side, one with a problem, drawn
while a wire is dragged) and a reading node (title "squeeze-1", subtitle "reducer", three inputs and
one output, then rows of readings: a [`ReductionMeter`](#reductionmeter) and two [`Lamp`](#lamp)s,
one with no reading).

```ts
import "@xyflow/react/dist/style.css";
import { CanvasTools, ConnectHints, ConnectStatus, connectTargets, EmptyCanvas, EmptyCanvasHint, GhostNode, GhostWire, Lamp, mergeFlowProps, Meter, MeterRow, NodeBox, nodeBoxSize, PortRow, ReductionMeter, useAddAt, useConnectHints, useContextAt, useFollowFit, Wire } from "@mcurcio/patchbay/graph";
```

Importing the layer loads its stylesheet (`dist/graph.css`) and imports `@xyflow/react` (React Flow
12.1.0 or newer, below 13: `useAddAt` reads the connection state `onConnectEnd` passes, first in
12.1.0), a peer dependency of this layer only: an app that uses `/graph` installs it, and loads React
Flow's own stylesheet as above. patchbay draws the nodes and edges React Flow places, and the
canvas's tools and hooks beside it (the hooks that need React Flow live here, not in `/hooks`), not a
wrapper around the canvas: the app renders React Flow's
`<ReactFlow>` itself, inside its `ReactFlowProvider`, turns its graph into React Flow nodes and
edges, lays them out (with the library it prefers, sizing nodes with [`nodeBoxSize`](#geometry))
and handles the events. `tokens.css` points React Flow's own variables at the tokens
([`tokens.md`](tokens.md#the-tokens)).

## `Meter`

A level bar on a decibel scale: the bar is the RMS, a tick is the held peak, and a lamp at the
full end lights when the signal clips. It is painted through refs and never re-renders through
React for a level: it reads its source through [`useLiveValue`](components.md#uselivevalue).

```tsx
<Meter subscribe={levels.subscribe} read={() => levels.get(portId)} label="Left output" ref={meter} />
```

| Prop | What it is |
|---|---|
| `subscribe` | `(listener) => unsubscribe`: the listener means a new value is ready to read |
| `read` | `() => readonly [peak, rms]`, linear amplitude, 1.0 being 0 dBFS. Not a number, or 0 and below, is silence |
| `orientation?` | `"horizontal"` (the default) or `"vertical"`; open, and one it does not know is drawn horizontal |
| `floor?` | dBFS at the bar's empty end, -60. The full end is 0 dBFS |
| `zones?` | `[mid, hot]` in dBFS, `[-18, -6]`: below `mid` the bar is `--pb-meter-low`, from `mid` `--pb-meter-mid`, from `hot` `--pb-meter-hot` |
| `holdMs?` | 1500: the tick (`--pb-meter-peak`) holds the highest peak this long |
| `fallDbPerS?` | 20: then the tick falls at this rate until it meets the current peak, which it then rides |
| `clipAt?` | 1.0 (0 dBFS), linear: a peak at or above it lights the clip lamp (`--pb-meter-hot`) |
| `clipHoldMs?` | 2000: how long the lamp stays lit after the last such peak |
| `label?` | Its accessible name (`role="img"`): what it measures, the app's words ("Left output"), winning over `labels.name`; the numbers are never announced |
| `labels?` | Its words ([rule 8](components.md#rules-every-component-keeps)), English in `defaultMeterLabels`: `name`, its accessible name when no `label` is given, "Level"; `title`, `(peakDb, rmsDb, clipped) => string`, writes the tooltip; the default, `defaultMeterTitle`, reads "peak -12.0 dB, rms -18.3 dB" (−∞ for silence) |
| `ref?` | A `MeterHandle`: `reset()` empties the bar and clears the hold and the lamp, as when the source closes |

Other native `<div>` props (`className`, `id`, `data-*`, pointer handlers) pass through.

- **The scale.** A level's place on the bar is `(dB - floor) / -floor`, clamped to the bar
  (`meterFraction`); `toDb` turns a linear amplitude into dBFS. `defaultMeterScale` holds the
  defaults above. A tick below the floor is not drawn.
- **Moving.** Times come from `performance.now()`, a monotonic clock. A new value asks for one
  animation frame; frames go on only while something moves: a held tick that will fall, a falling
  tick, a lit lamp counting down, or a tooltip not yet caught up with the level while hovered.
  When all is still, no frame is asked for. A new floor, hold, fall or lamp time redraws the level
  on it.
- **The tooltip** is written on pointer entry and then at most every 250 ms while the pointer stays
  (`meterTitleEveryMs`); it is never written while nobody hovers. It is a convenience: it shows on
  neither touch nor focus, and the numbers are never announced, so an app that needs them read
  writes them in the inspector ([U47](ux-rules.md#feedback)), from the same `read` through
  [`useLiveValue`](components.md#uselivevalue) painting a text node, with `toDb` and
  `formatMeterDb` (one decimal, −∞ for silence) or `labels.title` itself, so they read as the
  tooltip does.
- **Size and direction.** Horizontal fills its container's width (48 px when the container gives
  none) and is 6 px thick, filling from the inline start with the lamp, a 6 px square, at the
  inline end: from the left in left-to-right text and from the right in right-to-left text, and a
  change of `dir` is followed at once ([U72](ux-rules.md#right-to-left)). Vertical is 6 px wide and
  fills its container's height (48 px at least), filling from the bottom with the lamp on top, in
  either direction. The zones keep their places along the bar: the bar is drawn whole and clipped
  to the level.
- **Its CSS variables.** It sets four fractions on its element, 0 at the floor and 1 at 0 dBFS:
  `--pb-meter-level` and `--pb-meter-tick` as the level moves, `--pb-meter-mid-at` and
  `--pb-meter-hot-at` from `zones`. They are its own, not tokens; a brand changes the meter's
  colours through the meter tokens ([`tokens.md`](tokens.md#the-tokens)).
- **Reduced motion.** The level is information, not decoration, so it still moves; nothing else
  animates. **Forced colours:** the bar in `Highlight`, the tick and the lit lamp in `CanvasText`,
  the track and an unlit lamp outlined in `CanvasText`.
- It takes no focus and has no keyboard path of its own: it shows, and does nothing.

## `ReductionMeter`

A bar of an amount taken away, in dB: it hangs from its full
end, nothing taken away, and grows toward the other end on a linear scale from 0 to `max`, with a
tick holding the largest amount. It is painted as [`Meter`](#meter) is, through refs, and never
re-renders through React for a reading; its box is `Meter`'s, so one under a `Meter` lines up with it.

```tsx
<ReductionMeter subscribe={readings.subscribe} read={() => readings.get(id)} max={24} label="Reduction" ref={meter} />
```

| Prop | What it is |
|---|---|
| `subscribe` | `(listener) => unsubscribe`: the listener means a new reading is ready to read |
| `read` | `() => number \| null`: the amount taken away in dB, 0 and up, or `null` for no reading (not a number is no reading too). Drawn clamped to 0 … `max` |
| `max?` | dB at the bar's far end, 24; drawn within 1 to 120 (`reductionMaxRange`), a value outside at the nearer bound |
| `orientation?` | `"horizontal"` (the default: hangs from the inline end) or `"vertical"` (hangs from the top); open, and one it does not know is drawn horizontal |
| `holdMs?` | 1500: the tick (`--pb-meter-peak`) holds the largest amount this long, as `Meter`'s peak |
| `fallDbPerS?` | 20: then the tick falls at this rate until it meets the current reading, which it then rides |
| `label?` | Its accessible name (`role="img"`): what is taken away, the app's words, winning over `labels.name`; the numbers are never announced |
| `labels?` | Its words ([rule 8](components.md#rules-every-component-keeps)), English in `defaultReductionMeterLabels`: `name`, "Reduction"; `title`, `(db: number \| null) => string`, writes the tooltip; the default, `defaultReductionTitle`, reads "reduction 4.2 dB" (`formatMeterDb`'s one decimal) and "no reading" for `null` |
| `ref?` | A `MeterHandle`: `reset()` draws no reading and forgets the hold, as when the source closes |

Other native `<div>` props pass through.

- **The scale.** An amount's place is `db / max`, clamped (`reductionFraction`); `defaultReductionScale`
  holds the defaults above. The bar is `--pb-meter-reduction` on the track (`--pb-sunken`), at
  3:1 on the track and the box in light and dark, which `tokens.test.ts` holds for the base and the
  example brands ([`tokens.md`](tokens.md#the-tests)). Nothing taken away is an empty bar and no tick.
- **No reading** is the track alone with a dashed `--pb-line-strong` edge, no bar and no tick, so it
  never reads as nothing taken away; the hold is forgotten, so a reading that comes back starts
  afresh.
- **Moving.** As `Meter`'s: a new reading asks for one animation frame, and frames go on only while
  the tick is above the current reading (held or falling) or, while hovered, until the tooltip has
  caught up. The tooltip is written on pointer entry and then at most every `meterTitleEveryMs`
  (250 ms) while hovered; an app that needs the number read writes it in the inspector with
  `formatMeterDb` ([U47](ux-rules.md#feedback)).
- **Size and direction.** `Meter`'s box: 6 px thick, its container's width (48 px at least), with
  an empty 6 px square where `Meter`'s clip lamp is, so the tracks line up. Horizontal hangs from
  the inline end: the right in left-to-right text and the left in right-to-left text
  ([U72](ux-rules.md#right-to-left)); vertical hangs from the top, the square above it. It sets two
  fractions of its own on its element, `--pb-reduction-level` and `--pb-reduction-tick`.
- **Reduced motion.** The reading still moves; nothing animates. **Forced colours:** the bar in
  `Highlight`, the tick in `CanvasText`, the track outlined in `CanvasText` (dashed in `GrayText`
  with no reading).
- It takes no focus and has no keyboard path of its own: it shows, and does nothing.

## `Lamp`

An on/off light: a disc filled in its tone while on, a hollow ring in `--pb-quiet` while off, and
an empty dashed `--pb-line-strong` outline with no reading. The three are three shapes, not only
three colours, and the state is in words in its accessible name and its tooltip, so it never rests
on colour ([F13](foundations.md#tones)). It is painted through refs and never re-renders through
React for a reading.

```tsx
<Lamp subscribe={readings.subscribe} read={() => readings.isOn(id)} label="Open" labels={{ title: openWords }} />
```

| Prop | What it is |
|---|---|
| `subscribe` | `(listener) => unsubscribe`: the listener means a new reading is ready to read |
| `read` | `() => boolean \| null` (`LampState`): `true` on, `false` off, `null` no reading; anything else is no reading too |
| `tone?` | `"ok"` (the default) `\| "warn" \| "err" \| "quiet" \| "accent"`, open: what it is lit in while on (`--pb-ok` and the rest). One it does not know is lit in `--pb-muted` |
| `label?` | What the lamp shows, the app's words ("Open"); without it, `labels.name` |
| `labels?` | Its words ([rule 8](components.md#rules-every-component-keeps)), English in `defaultLampLabels`: `name`, "Light"; `title`, `(on: boolean \| null) => string`, the state in words, "on", "off" and "no reading", the tooltip; `named`, `(name, state) => string`, the accessible name from the two, "Light: on" |
| `ref?` | A `MeterHandle`: `reset()` draws no reading, as when the source closes |

Other native `<span>` props pass through.

- **Its name.** It is `role="img"`, its accessible name the state with what it shows ("Open:
  closed", in an app's words): a lamp is a state, not a number, so the state is read with its
  name, and an app need not write it again in words beside it. It is not a live region: a change
  is read when the person reaches the lamp, never announced as it happens.
- **Painting.** It writes its state, name and tooltip only when the state or its words change, not
  on every reading, so a source read 30 times a second costs nothing while the state holds.
- **Size.** An 8 px disc, as wide as it is tall; it sits wherever its slot puts it. In a row's
  trailing slot ([`MeterRow`](#meterrow), [`PortRow`](#portrow)) that is the slot's end, where a
  [`Meter`](#meter)'s clip lamp is.
- **Reduced motion.** Nothing animates: the state changes at once. **Forced colours:** on is a
  disc filled in `CanvasText`, off a `CanvasText` ring, no reading a dashed `GrayText` ring.
- It takes no focus and has no keyboard path of its own: it shows, and does nothing.

## Geometry

An app sizes its nodes before they render (dagre and ELK take sizes), so a node box's sizes are
fixed: exported constants, mirrored by `tokens.css` tokens of the same values that a brand may not
set. `NodeBox` and `PortRow` size themselves from the tokens; layout code reads the constants.

| Constant | Token | px | What it is |
|---|---|---|---|
| `NODE_WIDTH` | `--pb-node-width` | 240 | The default width; `NodeBox`'s `width` overrides it per node |
| `NODE_HEADER` | `--pb-node-header` | 46 | The header (title and subtitle), with or without a subtitle |
| `NODE_LINE` | `--pb-node-line` | 22 | The `line` row, when there is one |
| `NODE_CALLOUT` | `--pb-node-callout` | 36 | The callout row, when there is one: one line of words and a 22 px copy button (36 px on touch, the row's height) |
| `NODE_ROW` | `--pb-node-row` | 22 | One port row, or one row of readings ([`MeterRow`](#meterrow)) |
| `NODE_PAD` | `--pb-node-pad` | 8 | Above the first row and below the last, port rows and rows of readings together |
| `NODE_FOOTER` | `--pb-node-footer` | 28 | The footer, when there is one |
| `NODE_CONTROLS` | `--pb-node-controls` | 68 | The controls row, when there is one: a 28 px knob with a line of words above and below, and a rule |
| `HANDLE_SIZE` | `--pb-node-handle` | 10 | A handle's dot |
| `HANDLE_HIT` | `--pb-node-handle-hit` | 20 | A handle's hit area, centred on the dot; 32 on a touch screen |

`nodeBoxSize({ inputs, outputs, ports, meters?, line, callout?, controls?, footer, width? }) → { width, height }` is the
one formula, from counts and presences: `NODE_HEADER`, plus `NODE_LINE` with a line, plus `NODE_CALLOUT`
with a callout row (`callout`, false by default), plus
`2 × NODE_PAD + rows × NODE_ROW` when there are any rows (rows is the port rows, inputs plus outputs
stacked or the larger of the two side by side, a layout it does not know stacked, plus `meters`,
the rows of readings, 0 by default; a count below 0 is none), plus `NODE_CONTROLS` with a controls
row (`controls`, false by default), plus `NODE_FOOTER` with a footer. A shape without `meters`,
`callout` or `controls` is sized as it was before they existed. The box's 1 px border is inside these sizes; the selection ring is an outline outside them.

```ts
const { width, height } = nodeBoxSize({ inputs: 1, outputs: 2, ports: "stacked", line: false, footer: true });
const metered = nodeBoxSize({ inputs: 3, outputs: 1, ports: "stacked", meters: 2, line: false, footer: false });
const knobbed = nodeBoxSize({ inputs: 1, outputs: 1, ports: "stacked", line: false, controls: true, footer: true });
```

- **The tests.** `src/graph/node-box/geometry.test.ts` holds each token equal to its constant and
  covers rows of readings, with and without ports, the callout row and the controls row;
  `tokens.test.ts` fails on an example brand that sets a `--pb-node-*` token; the `All` stories of
  `NodeBox` measure rendered boxes in Chromium, under each example brand, against `nodeBoxSize`.
- **Touch.** A touch screen's 36 px target rule has one exception here: handles sit 22 px apart, so
  their hit area grows to 32 px (`--pb-node-handle-hit` under `(hover: none) and (pointer:
  coarse)`), and React Flow's `connectionRadius` finishes a drop near a handle.

## `NodeBox`

The body of an app's own node type: the app writes a node component that maps its data onto
`NodeBox` and registers it in `nodeTypes` (defined outside render, as React Flow asks). It renders
inside a React Flow node.

```tsx
function SourceBox({ data, selected }: NodeProps<SourceNode>) {
  return <NodeBox title={data.name} subtitle={data.kind} selected={selected} outputs={data.outputs} />;
}
const nodeTypes = { source: SourceBox };
```

| Prop | What it is |
|---|---|
| `title` | `ReactNode`, one line in `--pb-text-lg` at weight 600, cut with an ellipsis; a string is also its tooltip, a convenience: a cut title is written out whole as the inspector's title when the node is selected, the app's ([U47](ux-rules.md#feedback), [F20](foundations.md#type)). It names the box's group |
| `subtitle?` | `ReactNode`, the second header line in `--pb-text-sm` and `--pb-muted` (the type), cut with an ellipsis; a string is also its tooltip |
| `tone?` | `"ok" \| "warn" \| "err" \| "quiet" \| "off" \| "accent" \| "muted"`, open: a 4 px stripe down the box's start edge in the tone's token. None, or a tone it does not know, draws it in `--pb-line-strong` |
| `disabled?` | A dashed border, the stripe hatched (the tone and the surface in stripes), the words in `--pb-muted`. Drawing only: whether its ports still connect is the app's rule |
| `failed?` | The border in `--pb-err`, the header on `--pb-err-soft` and the line in `--pb-err`; the reason goes in `line`. With `disabled`, both looks |
| `change?` | `"added" \| "removed" \| "renamed" \| "changed"`, open: an edit not yet applied. A 2 px border in `--pb-added`, `--pb-removed`, `--pb-renamed` or `--pb-warn`, drawn inward so the size holds, and a [`Badge`](components.md#state) of the same tone in the header with the change's word, so it never rests on colour; `removed` also strikes the title through. A change it does not know: a `--pb-line-strong` border, and the string itself as the badge's word |
| `labels?` | Its words ([rule 8](components.md#rules-every-component-keeps)): the change badge's `added`, `removed`, `renamed` and `changed`, and the callout's copy button's `copy`, `copied`, `copySelected` and `copyRefused` ([`CopyButton`](components.md#actions)'s `copy`, `copied`, `selected` and `refused`; optional in `NodeBoxLabels`), English in `defaultNodeBoxLabels` |
| `status?` | Slot at the header's end (a `Pill`) |
| `line?` | `ReactNode`, one row under the header saying why the node is silent: `--pb-muted`, `--pb-err` when `failed`; one line, ellipsis; a string is also its tooltip, and a cut line is written out whole in the inspector with the node's state, the app's ([U47](ux-rules.md#feedback)) |
| `callout?` | Slot: a banner row under the line (under the header without one) and before the ports, for a value the person must act on, such as a code to type on another device. `NODE_CALLOUT` high, on `--pb-sunken` between two 1 px `--pb-accent` rules (`CanvasText` under forced colours), its words in 600 on one line, cut with an ellipsis (a string is also its tooltip; the whole value belongs in the inspector too, the app's) and selectable, so `nodeBoxSize({ callout: true })` sizes the box. It carries React Flow's `nodrag`, `nopan` and `nokey`, as the controls row does |
| `calloutCopy?` | The text the callout's copy button copies: given, a small [`CopyButton`](components.md#actions) sits at the callout's inline end, copying it without moving the node, and selecting the callout's words where the clipboard refuses. On touch it grows to 36 px, the row's height, over its rules, and the box keeps its size |
| `inputs?`, `outputs?` | `PortSpec[]`: each [`PortRow`](#portrow)'s props without `side` (`NodeBox` sets it), keyed by `id` |
| `ports?` | `"stacked"` (the default: the inputs' rows, then the outputs') or `"side-by-side"` (two columns, the inputs on the left and the outputs on the right, row *n* of each on one line), open; one it does not know is stacked |
| `meters?` | `MeterRowSpec[]`: rows of readings, each a [`MeterRow`](#meterrow)'s props, keyed by `id`. Drawn after every port row (after the outputs when stacked, below both columns, each the box's width, when side by side) and before the footer, inside the ports' padding: `NODE_PAD` above the first row and below the last, ports and rows of readings together, so `nodeBoxSize({ meters })` sizes the box. No row of readings sits beside a port, whatever the counts |
| `controls?` | Slot: one row of small controls ([`Knob`](components.md#knob)s, a [`Switch`](components.md#forms), a `NumberStepper`), after every port row and row of readings and before the footer, `NODE_CONTROLS` high above a `--pb-line` rule, laid side by side from the inline start and centred in its height; what does not fit is cut, as the box's size is fixed, so `nodeBoxSize({ controls: true })` sizes the box. It carries React Flow's `nodrag`, `nopan` and `nokey` classes, so a press or a drag in it is the control's and never moves the node or the view, and its keys (an arrow, Delete) never move or delete the node; an app that renames React Flow's `noDragClassName` or `noPanClassName` adds its own names to what it passes |
| `footer?` | Slot: one row at the foot (badges), above a `--pb-line` rule |
| `selected?` | From `NodeProps`: a 2 px outline in `--pb-accent` |
| `width?` | px, `NODE_WIDTH` by default |

Other native `<div>` props (`className`, `data-*`, `ref`) pass through to the root.

- **Focus and keys.** The root is `role="group"`, named by the title (`aria-labelledby`). React
  Flow's node wrapper keeps the focus, the selection, the dragging and the Delete key; it draws no
  focus ring, so the box draws one, 2 px in the accent and 2 px clear of the box, while the wrapper
  has `:focus-visible`. `NodeBox` adds no tab stop beyond what its slots hold (a controls row's
  controls are tab stops of their own, in the order they are given).
- **Measuring.** When its ordered list of port ids or its `ports` layout changes, `NodeBox` calls
  React Flow's `updateNodeInternals` for its own node (`useNodeId`), so a handle added or moved is
  measured and a wire to it is drawn; React Flow measures a node's handles itself when it first
  renders.
- **Motion.** Only the selection's colour moves, at `--pb-motion-fast` (0 ms under reduced motion).
  **Forced colours:** the stripe and the border in `CanvasText` (hatched for disabled), the change
  keeping its word in the badge, the selection in `Highlight`.

## `MeterRow`

A row of a node box that is not a port: no handle, the box's width, `--pb-node-row` high, its label
toward the inline start where an input's name sits, and a trailing slot for a reading
([`ReductionMeter`](#reductionmeter), [`Lamp`](#lamp), [`Meter`](#meter)). `NodeBox` draws its
`meters` with it; an app drawing a box of its own may use it alone, inside a React Flow node or not.

```tsx
<MeterRow id="reduction" label="reduction" trailing={<ReductionMeter {...reading} label="Reduction" />} />
```

| Prop | What it is |
|---|---|
| `id` | The row's id, the app's: `NodeBox` keys its rows by it, and it is set as `data-meter-id` |
| `label` | `ReactNode`, what the row reads; one line, cut with an ellipsis; a string is also the row's tooltip |
| `trailing?` | Slot at the row's inline end, laid out as `PortRow`'s trailing slot: it fills what the label leaves and puts its content at its end |
| `muted?` | The label in `--pb-muted`, as when the row has no reading (a disabled box mutes it too) |

- **Lining up.** It is laid out as an input `PortRow` without its handle: the same paddings (the
  handle's half and `--pb-space-3` at the inline start, `--pb-space-3` at the end), the same gap,
  type and trailing slot, so in left-to-right text its label lines up with the inputs' names and
  its slot ends where theirs does; a `ReductionMeter` there, in `Meter`'s box, has its full end
  where a `Meter`'s track ends in an input's slot.
- **Direction.** Unlike a port row, whose handle is physical, it follows the text direction:
  logical properties alone, so in right-to-left text its label is at the right and its slot toward
  the left ([U72](ux-rules.md#right-to-left)). (React Flow's canvas sets `direction: ltr`; an app
  that wants a box drawn right to left sets `dir` on it.)
- It takes no focus and has no keyboard path of its own; what its slot holds names itself. Nothing
  in it moves. **Forced colours:** its words in `CanvasText`, as any text.

## `PortRow`

One port: its handle at the box's edge and its words. `NodeBox` draws its rows with it; an app
drawing a box of its own may use it alone, inside a React Flow node.

| Prop | What it is |
|---|---|
| `id` | The handle id, passed to React Flow's `<Handle id>` unchanged (the app's own scheme) |
| `side` | `"input"` (a `target` handle on the left edge) or `"output"` (a `source` handle on the right). React Flow's positions are physical, so right-to-left text does not mirror the handles; the row's words follow its handle |
| `label` | `ReactNode`, the port's name; a string is also the row's tooltip, and a cut name is written out whole in the inspector's list of the node's ports, the app's ([U47](ux-rules.md#feedback)) |
| `typeLabel?` | `ReactNode`, after the label in `--pb-muted`, the code face (the port's type) |
| `hint?` | `"ok" \| "no" \| "origin" \| null`, open, while a wire is dragged: `origin` the handle the drag began at (an accent ring); `ok` accepts it (the dot in `--pb-ok`, grown to 12 px); `no` refuses it (the dot in `--pb-off`, the words muted, a not-allowed cursor); `null` no drag. One it does not know is drawn as `null`. Not given, the row takes its hint from the nearest [`<ConnectHints>`](#useconnecthints) (none outside one); given, even as `null`, it wins over that |
| `reason?` | Why `no`: the handle's and the row's tooltip while `hint` is `no`. A reason from `<ConnectHints>` comes first, and is also [`ConnectStatus`](#connectstatus)' words; a row's own `reason` is not, so the app says it in words too ([U47](ux-rules.md#feedback)) |
| `problem?` | `string`: a [`WarnMark`](components.md#state) beside the label, with this as its words |
| `trailing?` | Slot at the row's inner end, toward the box's centre (a [`Meter`](#meter)) |
| `connectable?` | `true` by default; `<Handle isConnectable>` |

- **React Flow's handle.** Its classes (`react-flow__handle`, `source`, `target`,
  `connectable…`, `react-flow__handle-left` or `-right`) stay, so its connection logic and
  `connectionRadius` work as on any handle; `PortRow` adds `pb-port-handle` and `data-hint`, and
  `data-side` and `data-hint` on the row.
- **Size.** The row is `--pb-node-row` high. The handle is the hit area, `--pb-node-handle-hit`
  square and transparent, centred on the box's edge; its dot is `--pb-node-handle`, drawn in React
  Flow's handle colours (`--xy-handle-*`, which `tokens.css` points at the tokens).
- **Motion.** The hint's change of size and colour is at `--pb-motion-fast`, none under reduced
  motion. **Forced colours:** the dot in `CanvasText`; a hint shows as the dot's border,
  `Highlight` for `ok` and `origin`, `GrayText` for `no`.

## `useConnectHints`

One rule for which ports may be joined, used both for the hints every [`PortRow`](#portrow) shows
while a wire is dragged and for React Flow's own check on the drop.

```tsx
const hints = useConnectHints(canConnect);
<ConnectHints value={hints.value}>
  <ReactFlow {...mergeFlowProps(hints.flowProps, { onConnect })} … >
    <ConnectStatus value={hints.value} refused={hints.refused} />
  </ReactFlow>
</ConnectHints>
```

- **The rule.** `canConnect(from, to) → true | false | string`, where `PortRef` is
  `{ nodeId, handleId: string | null }` (`null` for a handle without an id). `from` is always the
  output and `to` the input, whichever end the drag began at. `true` accepts; `false` refuses; a
  string refuses and is the reason, which becomes the refusing handle's and row's tooltip and
  [`ConnectStatus`](#connectstatus)' words. The
  newest `canConnect` is used; it need not be stable.
- **Once per candidate per drag.** Each pair's verdict is asked of the rule once between the drag's
  start and its end and kept, for the hints and the drop check alike; the next drag asks again.
  Outside a drag, React Flow's check asks the rule each time.
- **`flowProps`**: `onConnectStart`, `onConnectEnd` and `isValidConnection`, for `<ReactFlow>`. The
  check accepts only when `canConnect` says `true` for React Flow's source and target. The object
  is the same across renders. The hints' state changes twice per drag, at its start and its end,
  never per pointer move, so the rows re-render twice per drag.
- **`refused`**: the last drop on a handle that the rule refused, `{ port, reason? }` (`port` a
  `PortRef` with its `side`, `reason` the rule's string when it gave one), kept from the drag's end
  until the next drag begins, for [`ConnectStatus`](#connectstatus); `null` after a drag that ended
  otherwise (accepted, on empty canvas, or on the origin's own side, which is not a candidate). It
  changes with the hints' two changes per drag, never between them.
- **`value`** goes to `<ConnectHints>`, a context every `PortRow` inside it reads (`null` while no
  wire is dragged): the handle the drag began at is `origin`; each handle on the other side `ok` or
  `no` with its reason; handles on the origin's side `null`, as they are not candidates in React
  Flow's strict connection mode. A row given its own `hint` keeps it. `value.origin` is the drag's
  `PortRef` and `side`; `value.hintFor(port, side)` is the hint for one handle, as `PortRow` asks.
- It draws nothing and has no keyboard path of its own: React Flow's connections are made with a
  pointer (or touch), and the keyboard's is the inspector's "Connect to"
  ([patterns](patterns.md#connecting)), listed by [`connectTargets`](#connecttargets) from the
  same rule.

### `connectTargets`

`connectTargets(port, side, candidates, canConnect) → { accepted, refused }` lists the ports one
port may be joined to, for the inspector's "Connect to" [`Select`](components.md#forms), the
keyboard's path for connecting ([U2](ux-rules.md#focus-and-keyboard),
[U56](ux-rules.md#live-pending-queued-refused)). It judges by the same
`canConnect` and the same verdicts as the hints and the drop, so the choice never offers what a
drag would refuse.

```tsx
const { accepted } = connectTargets(port, "input", graphPorts, canConnect);
<Select onChange={(e) => connect(e.target.value)}>{accepted.map((p) => <option key={key(p)} value={key(p)}>{name(p)}</option>)}</Select>
```

- **`port`** is a [`PortRef`](#useconnecthints) and `side` its side; **`candidates`** are the
  app's ports as `ConnectCandidate`s (`PortRef` with its `side`), any type that carries those, so
  each keeps the app's own fields (a label) through the lists.
- **The verdicts.** The rule is asked with the output first, whichever side `port` is on, as a
  drag would ask it: `true` accepts; `false` refuses; a string refuses and is the reason.
  Candidates on `port`'s own side are not candidates, as in React Flow's strict connection mode,
  and are in neither list. Each pair is asked once.
- **`accepted`** is the accepted candidates in the order given; **`refused`** the refused ones on
  the other side, in order, each `{ port, reason? }` with the rule's string when it gave one.
- It is pure and draws nothing. The `Select`, its words and what choosing does (a request, or a
  queued change, as a drop) are the app's. Moving a node from the keyboard is React Flow's own:
  Enter selects the focused node and the arrow keys move it, which `NodeBox` leaves alone.

### `mergeFlowProps`

`mergeFlowProps(...objects)` joins the props several hooks and the app give `<ReactFlow>` into one
object. A handler given by more than one object calls each in order, with the same arguments;
`isValidConnection` accepts only when each accepts, stopping at the first that refuses. Any other
prop is the last object's that gives it, and an `undefined` object or prop gives nothing. It
returns a new object each call (its handlers new too); React Flow takes changed handlers as they
come.

## `ConnectStatus`

The canvas's status line for connecting, as a child of the app's `<ReactFlow>`: while a wire is
dragged it says why the port under the pointer (or the finger) refuses it, and after a drop the
rule refused, the verdict, so the reason is never only a tooltip ([U47, U59](ux-rules.md#feedback)).
Its words come from [`useConnectHints`](#useconnecthints), the one rule the hints and the drop check
use, so it never says what they do not.

| Prop | What it is |
|---|---|
| `value` | `useConnectHints`'s `value`: the drag in progress, or `null` |
| `refused` | `useConnectHints`'s `refused`: the last refused drop, or `null` |
| `position?` | Its place, React Flow's `PanelPosition`: `"bottom-center"` by default. One it does not know is passed on, and React Flow places nothing |
| `labels?` | Its words ([rule 8](components.md#rules-every-component-keeps)): `refuses(reason)`, over a refusing port, the rule's reason or "This port refuses the wire"; `notConnected(reason)`, after a refused drop, the reason alone or "Not connected" when the rule gave none; `defaultConnectStatusLabels` |
| `className?` | Added to the panel's `pb-connect-status` |

- **What it says.** During a drag, for the handle React Flow's connection state has under the drag
  (within `connectionRadius`, so a finger near a handle counts), the hint `value.hintFor` gives:
  `no` says `labels.refuses(reason)`; `ok`, the origin's side and no handle say nothing. A row's own
  `hint` is the app's drawing, not the rule, and the line does not read it. Once no wire is dragged,
  a refused drop says `labels.notConnected(reason)` until the next drag begins.
  `connectStatusWords(value, refused, over, labels?)` is that rule, exported and pure. It re-renders
  only when the handle under the drag changes, never per pointer move.
- **What is read.** The words are one `role="status"` region, there from the first render with
  none, so each change is read politely ([U42](ux-rules.md#feedback)).
- **Look.** `--pb-text-sm` words on `--pb-raised`, edged in `--pb-line` with the box radius and
  `--pb-shadow`, 420 px wide at most; with no words it draws nothing. It takes no pointer events,
  so a wire dragged under it still reaches the ports. It does not animate. **Forced colours:** the
  edge in `CanvasText`.
- It takes no focus and has no keys: it says, and does nothing.

## `EmptyCanvasHint`

An empty canvas's words, as a child of the app's `<ReactFlow>`: that it is empty, and how to add,
drawn on the canvas itself in React Flow's `<Panel>`, gone with the first node
([U35](ux-rules.md#states)). The add gestures are said only beside the app's add key or command,
so its words never name a pointer alone ([U25](ux-rules.md#words)).

```tsx
<ReactFlow {...addAt.flowProps} … >
  <EmptyCanvasHint keys="A" add={!readOnly} />
</ReactFlow>
```

| Prop | What it is |
|---|---|
| `children?` | The app's own words, in place of `labels.noNodes`, above the gestures |
| `empty?` | Whether the graph is empty; without it, while React Flow holds no nodes. An app that draws a node that is not yet the graph's (a [`GhostNode`](#ghostnode)) passes it |
| `add?` | Whether adding is on, so the gestures are said; `true` by default. Pass `useAddAt`'s `enabled`, so a read-only graph keeps the words alone |
| `keys?` | The app's add key, a key string as [`useShortcuts`](components.md#useshortcuts) takes it (`"A"`), written through `keyLabel` after the gestures; the hint binds nothing |
| `command?` | The name of the app's add command as its palette shows it (`"Add node"`), said after the gestures when there is no `keys` |
| `platform?` | The platform the key is written for; the browser's by default |
| `position?` | Its place, React Flow's `PanelPosition`: `"top-center"` by default. One it does not know is passed on, and React Flow places nothing |
| `labels?` | Its words ([rule 8](components.md#rules-every-component-keeps)): `noNodes`, "This graph has no nodes yet."; `add(gesture, keys, command)`, called only with a key or a command: "Double-click to add a node" with a pointer and "Double-tap to add a node" on a touch screen ([`useMediaBreakpoint`](components.md#usemediabreakpoint)`().touch`), then ", or press A" with the key, or ", or use “Add node”" with only the command; `defaultEmptyCanvasHintLabels` |
| `className?` | Added to the panel's `pb-empty-canvas` |

- **What it says.** With no key and no command, only its words: "This graph has no nodes yet.",
  or the app's. While the canvas is empty it always says something, adding on or off.
- **What is read.** Its words are ordinary text, not a live region: they are there while the canvas
  is empty, and a node arriving is the canvas's own news.
- **Look.** `--pb-text-md` words, the gestures under them in `--pb-text-sm` and `--pb-muted`, on
  `--pb-raised`, edged in `--pb-line` with the box radius and `--pb-shadow`, 420 px wide at most and
  centred. It takes no pointer events, so a double-click on it reaches the canvas and adds. It does
  not animate. **Forced colours:** the edge in `CanvasText`.

## `EmptyCanvas`

A slot for the app's own empty state, as a child of the app's `<ReactFlow>`: whatever it is given
(words, a template picker, a button that adds the first node), drawn on the canvas in React Flow's
`<Panel>` while the graph has no nodes and gone with the first ([U35](ux-rules.md#states)). Given no
children, it draws [`EmptyCanvasHint`](#emptycanvashint)'s default instead; for the hint with the
app's key or command, use `EmptyCanvasHint` itself.

```tsx
<ReactFlow … >
  <EmptyCanvas>
    <Button tone="primary" onClick={addFirst}>Add a node</Button>
  </EmptyCanvas>
</ReactFlow>
```

| Prop | What it is |
|---|---|
| `children?` | The app's empty state; without it, `EmptyCanvasHint`'s default |
| `empty?` | Whether the graph is empty; without it, while React Flow holds no nodes, as the hint's |
| `position?` | Its place, React Flow's `PanelPosition`: `"top-center"` by default |
| `className?` | Added to the panel's `pb-empty-canvas-slot` (without children, to the hint's) |

- **Look.** Placed as the hint is (below the canvas's top edge, centred, never wider than the canvas
  less its margins), in `--pb-font-ui` at `--pb-text-md` in `--pb-text`, with no surface of its
  own: what it draws is the app's.
- **Pointer.** Unlike the hint it keeps React Flow's pointer events, so its controls can be
  pressed; a double-click on it does not reach the canvas.

## `Wire`

An edge type the app registers in `edgeTypes` (defined outside render, as React Flow asks); its
look arrives as the edge's `data`, a `WireData` (`type WireEdge = Edge<WireData, "wire">`).

```tsx
const edgeTypes = { wire: Wire, ghost: GhostWire };
const edge: WireEdge = { id, source, sourceHandle, target, targetHandle, type: "wire", data: { tone: "ok", emphasis } };
```

| `WireData` | What it is |
|---|---|
| `tone?` | [`Pill`](components.md#state)'s tones (`ok`, `warn`, `err`, `quiet`, `off`, `accent`, `muted`), the changes (`added` in `--pb-added`, `removed` in `--pb-removed`, `renamed` in `--pb-renamed`, `changed` in `--pb-warn`) and `refused` (`--pb-err`); open. None is React Flow's edge stroke (`--xy-edge-stroke`, which `tokens.css` points at `--pb-muted`), and one it does not know is `--pb-muted` ([F7](foundations.md#tones)). Selected, the wire is `--pb-accent` whatever its tone |
| `emphasis?` | The signal's level, `0` to `1` (clamped; not a number is `0`): 1.5 px to 3.5 px thick and from 45 % to full opacity. None is the plain wire, 1.5 px at full opacity |
| `dashed?` | Dashes (6 on, 4 off). A queued edit is `tone` (a change) and `dashed`; a change tone is dashed whatever this says, so it never rests on colour ([F13](foundations.md#tones)). A request on its way is a [`GhostWire`](#ghostwire), not a `Wire` |
| `flow?` | Round dots 12 px apart moving along the wire toward the input, one period per `--pb-motion-flow` |
| `arrow?` | An arrowhead at the input end, its tip on the handle and pointing into the node from the handle's side, 8 px long; drawn by `Wire` (not an SVG `<marker>`), so it takes the tone |
| `label?` | `ReactNode` at the midpoint, on the raised surface in `--pb-text-sm`, through React Flow's `EdgeLabelRenderer`; it takes no pointer events. An `err` or `refused` wire says why in it, or in the inspector when the reason is longer ([F13](foundations.md#tones)) |
| `title?` | `string`: a `<title>` on the hit path, the wire's tooltip. A convenience only, for a pointer: what it says is also in words, in `label` or in the inspector when the wire is selected ([U47](ux-rules.md#feedback)) |

- **React Flow's edge.** The visible path is React Flow's `BaseEdge`, so it keeps
  `react-flow__edge-path` (`Wire` adds `pb-wire-path`) and the edge's `markerStart`, `markerEnd`
  and `style`. The hit path is `Wire`'s own, with the same `react-flow__edge-interaction` class
  and the edge's `interactionWidth` (20 px by default, none at 0), so it can carry the `<title>`.
  React Flow's wrapper keeps the edge's focus, selection and Delete key. The path is React Flow's
  bezier.
- **Focus.** While React Flow's edge wrapper has `:focus-visible`, `Wire` draws a 2 px ring in the
  accent along the whole path, 2 px clear of the stroke at any level (two paths under the wire, the
  ring and a gap in `--pb-surface`, hidden otherwise and taking no pointer events). The stroke
  keeps its tone while focused (React Flow's own focus rule would restroke it in the selected
  colour), so focus and selection are two looks and show together on a focused, selected wire
  ([U17](ux-rules.md#focus-and-keyboard)). Forced colours: the ring in `CanvasText`, its gap
  `Canvas`.
- **The level without a rebuild.** The path, the flow and the arrow are built only when an end, the
  flow, the arrow or the tooltip changes. The level is set as `--pb-wire-emphasis` on the wire's
  group (`.pb-wire`, which also carries `data-tone`, `data-selected`, `data-dashed` and
  `data-emphasis`), and the stylesheet draws the width and the opacity from it, so a new level
  restyles the path without touching it. It is the wire's own variable, not a token.
- **Motion.** A change of width or opacity takes `--pb-motion-fast`. The flow is an infinite
  animation, so under reduced motion its dots are not drawn at all. **Forced colours:** the stroke
  and the arrow in `CanvasText` (`Highlight` selected); the dashes and the arrow stay.

## `GhostWire`

A request on its way, before the app's graph holds the edge. The app adds it as an edge of type
`ghost` between the two handle ids, with `selectable`, `focusable` and `deletable` false, and
removes it when the request is answered; a refused one goes with the toast that says why
([U58](ux-rules.md#live-pending-queued-refused)).
`data` is a `GhostWireData` (`type GhostWireEdge = Edge<GhostWireData, "ghost">`):

| `GhostWireData` | What it is |
|---|---|
| `tone?` | `"pending"` (the default: dashed in `--pb-quiet` at 60 % opacity) or `"refused"` (dashed in `--pb-err`, at full opacity); open, and one it does not know is dashed in `--pb-muted` at 60 % opacity ([F7](foundations.md#tones)) |
| `label?` | `ReactNode` at the midpoint, through `EdgeLabelRenderer`, its dashed border in the tone (`--pb-line-strong` for one it does not know), its words in `--pb-muted` (`--pb-err` when refused) |

- It draws with React Flow's `BaseEdge` (`react-flow__edge-path`, plus `pb-ghost-wire-path`) and
  no hit path, and takes no pointer events: it is a sign of a request, not a thing to act on. Its
  drawing is `aria-hidden`; React Flow's wrapper names the edge as it names any.
- **Forced colours:** the dashes in `GrayText`, `CanvasText` when refused.

## `GhostNode`

An add on its way, before the app's graph holds the node: a node type the app registers as
`ghost` (`nodeTypes={{ ghost: GhostNode }}`) and places at the point the add was asked, with
`selectable`, `focusable`, `deletable`, `draggable` and `connectable` false, removing it when the
request is answered ([U51, U52](ux-rules.md#live-pending-queued-refused)). `data` is a
`GhostNodeData` (`type GhostNodeNode = Node<GhostNodeData, "ghost">`):

| `GhostNodeData` | What it is |
|---|---|
| `title` | `ReactNode`, the node's name as it will be (`type 2`); one line, cut with an ellipsis |
| `subtitle?` | `ReactNode`, the second header line (its type) |
| `line?` | `ReactNode`, one row under the header ("Adding"); none by default |
| `inputs?`, `outputs?`, `ports?`, `footer?`, `width?` | The shape of the node it stands for, as [`nodeBoxSize`](#geometry) takes it (no ports, stacked, no footer, `NODE_WIDTH` by default), so the ghost takes the room the node will |

- **Size.** `ghostNodeSize(data)` is `nodeBoxSize` of that shape, its `line` counting as the node's
  line row; the ghost is drawn at that size, its 1 px border inside it, so a layout that sized the
  node sizes the ghost.
- **Look.** A 1 px dashed border in `--pb-quiet` with the box radius, no surface and no shadow, its
  words in `--pb-muted` (the title in `--pb-text-lg` at weight 600, the subtitle and line in `--pb-text-sm`), at 60 %
  opacity, as a pending [`GhostWire`](#ghostwire) is ([F9](foundations.md#tones)). It has no
  handles and no tone: a refused add's reason stays where it was asked (the form), and the ghost
  goes. **Forced colours:** the dashes and the words in `GrayText`.
- **Not a thing.** It takes no pointer events, nor does React Flow's wrapper round it (even when
  the app gives the canvas node handlers), so a press on it reaches the canvas. Its drawing is
  `aria-hidden`: the busy button that sent the request says it is on its way. It does not animate.

## `CanvasTools`

A canvas's tools, as a child of the app's `<ReactFlow>`: zoom in, zoom out, fit, and when the app
gives them, tidy and the minimap, as one [`ToolGroup`](components.md#layout) in React Flow's
`<Panel>` (one Tab stop, the arrow keys between the tools, 40 px tools on touch), and React Flow's
`<MiniMap>` while the minimap is on.

```tsx
const follow = useFollowFit({ key: layoutKey, onFitted });
<ReactFlow {...mergeFlowProps(follow.flowProps, addAt.flowProps)} … >
  <CanvasTools onFit={follow.fit} onViewMove={follow.stop} onTidy={tidy} minimap={minimap} onMinimap={setMinimap} />
</ReactFlow>
```

| Prop | What it is |
|---|---|
| `position?` | The panel's place, React Flow's `PanelPosition`: `"bottom-left"` by default. One it does not know is passed on, and React Flow places nothing |
| `fitOptions?` | React Flow's `FitViewOptions` for the fit tool |
| `onFit?` | Replaces the fit tool's own fit; pass `useFollowFit`'s `fit`, so the tool also follows again |
| `onViewMove?` | Called when the person moves the view through the tools: each press of a zoom tool (before it zooms), and each change of the viewport while a press is down on the minimap or during a wheel on it. Pass `useFollowFit`'s `stop`, so these moves stop following as a pan on the canvas does ([U63](ux-rules.md#the-view-and-the-canvas)) |
| `onTidy?` | The tidy tool, shown only when given: the layout is the app's |
| `minimap?`, `onMinimap?` | The minimap tool, shown only with `onMinimap(next)`, pressed (`aria-pressed`) while `minimap` is true; `<MiniMap>` is drawn while `minimap` is true, named by the tool's word |
| `minimapNodeClassName?` | `string` or `(node) → string`, React Flow's `<MiniMap nodeClassName>`, so the app colours the minimap by its nodes' state |
| `nodeTone?` | `(node) → string \| undefined`: each node's tone in the minimap, by [`NodeBox`](#nodebox)'s tone words (`ok`, `warn`, `err`, `quiet`, `off`, `accent`, `muted`). Its shape is filled with that tone's token (a `pb-minimap-tone-<tone>` class added after the app's `minimapNodeClassName`, which it outranks); a tone it does not know, or none, adds nothing, so the node keeps the app's class or the minimap's own fill. Under forced colours a toned node is `CanvasText`: the tone is colour alone here, and the box itself says the state in words |
| `keyShortcuts?` | Partial `{ zoomIn, zoomOut, fit, tidy, minimap }` of `aria-keyshortcuts` values: the app's own bindings, set on the tools and shown in their tooltips ("Fit the view (F)"), not bound |
| `labels?` | Its words ([rule 8](components.md#rules-every-component-keeps)): `toolbar`, `zoomIn`, `zoomOut`, `fit`, `tidy`, `minimap`; the defaults, `defaultCanvasToolsLabels`, are "Canvas", "Zoom in", "Zoom out", "Fit the view", "Tidy the layout" and "Minimap" |
| `className?` | Added to the panel's `pb-canvas-tools` |
| `children?` | More tools (`IconButton`s) after patchbay's, in the same group |

- **Motion.** Zoom and the fit tool's own fit move over `--pb-motion-slow`, read from the canvas's
  element at each move, so a brand's duration holds and reduced motion (where `tokens.css` sets it
  to 0 ms) moves at once; without the tokens loaded, 180 ms, or none under reduced motion.
- The minimap is React Flow's, coloured by `tokens.css`'s `--xy-minimap-*` map, framed in
  `--pb-line` with the group's radius and shadow (`pb-canvas-minimap`). It is pannable and
  zoomable, as React Flow's own `pannable` and `zoomable` make it: a drag on it moves the view and a
  wheel on it zooms. React Flow moves the view by code for these, with no event, so `onViewMove`
  is how they reach `useFollowFit`. **Forced colours:** the
  frame in `CanvasText`.
- The glyphs are the [icon set](icons.md)'s (`ZoomInGlyph`, `ZoomOutGlyph`, `FitGlyph`,
  `GridGlyph`, `MapGlyph`), hidden from screen readers; each tool is named by its word. A tool the
  app adds draws its glyph from the set, or with [`Glyph`](components.md#actions) when the set lacks
  it, so it sits beside them.

## `useAddAt`

Adding a node at a place on the canvas: `useAddAt(onAddAt, options?)` → `{ flowProps }`.

- **`onAddAt(point, from?)`.** `point` is in flow coordinates (React Flow's
  `screenToFlowPosition`). A double-click on empty canvas gives no `from`. A wire dropped on empty
  canvas, where no handle took it, gives `from`, the [`PortRef`](#useconnecthints) the wire began
  at with its `side` (`"output"` or `"input"`). What to add, and whether to join it, is the app's.
- **Only empty canvas.** A double-click counts only on React Flow's pane, not on a node, an edge, a
  handle or a panel; a drop counts only where no handle took it (React Flow's `toHandle` is none)
  and the pane is under the drop. A touch drop's point is read from `changedTouches`, and the
  element under it from the page, as a touch's end is on the element it began on.
- **`flowProps`**: `onDoubleClick`, `onConnectStart`, `onConnectEnd` and, while adding is on,
  `zoomOnDoubleClick: false`, for `<ReactFlow>` (with others through
  [`mergeFlowProps`](#mergeflowprops)). React Flow's zoom on double-click is off while adding is on,
  as the double-click is the add. The object is the same across renders while `enabled` holds (its
  handlers always), and the newest `onAddAt` is called.
- **`options.enabled`** (`true`) switches adding off, as while the graph is read-only: neither a
  double-click nor a drop adds, and `flowProps` leaves `zoomOnDoubleClick` out, so a double-click
  zooms in as React Flow's own does (or as the app's own `zoomOnDoubleClick` says).
- A double-click has no keyboard path; the app's own add command (a palette entry, a button) is
  that path.

## `useContextAt`

A context menu at a point on the canvas: `useContextAt(onContextAt, options?)` → `{ flowProps }`.
A right-click, or a long-press on a touch screen, on a node or on empty canvas asks the app to open
its [`CommandPalette`](components.md#commands-and-keys) there, with the selection's (or the pressed
node's) commands first; there is no menu of its own ([U66](ux-rules.md#the-view-and-the-canvas)).

```tsx
const context = useContextAt(({ at, node }) => openPalette({ at, node }));
<ReactFlow {...mergeFlowProps(addAt.flowProps, context.flowProps)} … />
```

- **`onContextAt({ point, at, node?, by })`.** `point` is in flow coordinates, as `useAddAt`'s;
  `at` is the same point in the window's, as the palette's `at` takes it; `node` is the node
  pressed, as React Flow holds it (absent on empty canvas); `by` is `"contextmenu"` (a right-click) or
  `"long-press"`.
- **What counts.** React Flow's pane and its nodes. A handle, an edge or a panel is not a place for
  it: a right-click there is the browser's, and a long-press there nothing.
- **The right-click** is React Flow's `onPaneContextMenu` and `onNodeContextMenu`; the browser's own
  menu is prevented where it asks.
- **The long-press.** Touch has no contextmenu on every browser (iOS fires none), so the hook times
  it: a primary touch held for `LONG_PRESS_MS` (500 ms) without moving more than `LONG_PRESS_SLOP`
  (10 px) asks, at the point where it began. A move past the slop (a pan or a drag), a lift, a
  cancel or a second finger (a pinch) before then asks nothing. A contextmenu that comes while the
  touch is held (Android fires one) is that same long-press, so a press asks once. The click its lift
  makes is swallowed, so it neither selects nor clears the selection the menu is for; the next press
  anywhere on the page ends the swallow, so a lift that makes no click leaves the menu's own click
  alone. A mouse's or
  a pen's press is never timed.
- **`flowProps`**: `onPaneContextMenu`, `onNodeContextMenu` and the pointer handlers
  (`onPointerDown`, `onPointerMove`, `onPointerUp`, `onPointerCancel`), for `<ReactFlow>` (with
  others through [`mergeFlowProps`](#mergeflowprops)). The object is the same across renders, and
  the newest `onContextAt` is called.
- **`options.enabled`** (`true`) switches it off, as an app with no commands at a point would: a
  right-click is the browser's again, and a long-press nothing.
- It draws nothing. Its keyboard path is the palette's own key (Mod+K, U18), whose commands act on
  the selection ([U2](ux-rules.md#focus-and-keyboard)).

## `useFollowFit`

Keeping the whole graph in view until the person takes the view over:
`useFollowFit({ key, fitOptions?, onFitted? })` → `{ following, fit, stop, flowProps }`.

- **Following** (from the start), the view fits again whenever `key` changes (`Object.is`; the
  app's value that changes when nodes are added, removed or laid out) and whenever the canvas
  changes size, each time once every shown node is measured. These fits are instant.
- **The person's move stops it.** `flowProps` holds `onMoveStart`, `onMove` and `onMoveEnd`: a
  move with an event (a drag, a wheel, a pinch) sets `following` to false as soon as one of its
  steps, or its end, has the viewport changed from where it began. Each step counts, not only the
  end, because d3-zoom folds a fit that lands during the person's move into the person's gesture,
  which can then end where it began. A press that moves nothing (React Flow starts a move on every
  press on the pane, so a click to deselect or a double-click to add) keeps following, and a move
  made by code has no event and changes nothing. `stop()` stops following as the person's move does,
  for every move the person asks for that the view makes by code: [`CanvasTools`](#canvastools)'
  zoom tools and minimap (pass it as their `onViewMove`), the app's own zoom keys (call it beside
  the zoom), and going to a node ([U63](ux-rules.md#the-view-and-the-canvas)). `fit()` fits now, moving as the fit tool does (over `--pb-motion-slow`), and follows
  again.
- **`onFitted(viewport)`** is called after each fit has landed, in the frame after the viewport is
  set, with React Flow's viewport: an app, or its browser tests, can mark the layout ready on it
  instead of waiting on a timer. With no node there is nothing to fit; the view stays, and
  `onFitted` is still called.
- `fitOptions` (React Flow's `FitViewOptions`) apply to every fit, the newest each time.
