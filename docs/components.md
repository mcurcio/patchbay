# Components

What patchbay has built, layer by layer: what each component is for, its props, and how it behaves
from the keyboard and on touch. Storybook shows every state of each under the base theme and the
example brands, light and dark; the props' own doc comments (in each `Name.tsx`) are the reference
for every field.

```ts
import { SearchGlyph } from "@mcurcio/patchbay/icons";
import { Button, Field, TextInput } from "@mcurcio/patchbay/primitives";
import { useLiveValue, useMediaBreakpoint, usePersistentState, useShortcuts, useTheme, useToasts } from "@mcurcio/patchbay/hooks";
```

Importing a layer loads its stylesheet (`dist/primitives.css`); an app loads the tokens and its
brand first ([`tokens.md`](tokens.md#writing-a-brand)). Components set their own box, type and
focus ring, so none needs `base.css`.

## Rules every component keeps

1. **Components only draw.** Data comes in as props; what the person does goes out as callbacks.
   No fetching, no protocol types, no global state.
2. **Every enum is open.** A tone, size or layout a component does not know is drawn neutrally (by
   its own word, where it shows one), never a failure. Types are written
   `"ok" | "warn" | (string & {})`, and each is set as a `data-*` attribute its stylesheet keys on.
3. **Slots over flags.** What one app has and another lacks goes in a slot (`actions`, `detail`),
   a `ReactNode`, never a boolean per feature.
4. **Tokens only.** No colour, radius, shadow or duration outside the token files; a test fails on
   one ([`tokens.md`](tokens.md#the-tests)). A control's height, the glyph box, a tick box, a
   field's label column, the touch targets and the touch text are size tokens (a 28 px button is
   `--pb-control`, a 36 px touch target `--pb-touch-target`); other sizes in px are written in the
   component's stylesheet.
5. **Controlled.** Open state, sizes, choices and values are props with change callbacks; a
   component keeps state of its own only where the app never needs it (a splitter's drag in
   progress, the toolbar's tab stop).
6. **Hot values stay out of React state.** Anything updated many times a second (levels, metrics)
   is read through a subscription and painted through refs.
7. **Keyboard, touch and reduced motion are built in.** Each component keeps the
   [UX rules](ux-rules.md): focus is visible ([U1](ux-rules.md#focus-and-keyboard)), every action
   has a keyboard path ([U2](ux-rules.md#focus-and-keyboard)), targets and text fields take their
   touch sizes ([density and touch](foundations.md#density-and-touch)), and reduced motion and
   forced colours are kept ([reduced motion](ux-rules.md#reduced-motion),
   [forced colours](ux-rules.md#forced-colours)).
8. **Words: the `labels` prop.** A component says no app's words. The words it supplies itself
   (a close button's name, a placeholder, an empty list's line, a tooltip, words only a screen
   reader reads) come through one prop, `labels`: a partial object merged over English defaults
   (`{ ...defaultXLabels, ...labels }`), its type `XLabels` and its defaults `defaultXLabels`
   exported from the layer beside the component. A word that depends on a value is a function in
   it (`more(n)`). The app's own content (`Field`'s and `Pill`'s `label`, the names `Splitter` and
   `Toolbar` require, `Button`'s `busyLabel`, what a `Meter` measures) stays a prop of its own.
   There is no app-wide provider: an app passes each component its words.

Common prop names mean the same everywhere:

| Prop | Means |
|---|---|
| `tone` | What a state or action is ([the tones](foundations.md#tones)); an open enum |
| `size` | `md` (the default) or `sm`, the compact one for dense rows |
| `label` | The accessible name, or the words a screen reader reads (`Pill`'s and `Checkbox`'s are also shown) |
| `labels` | The component's own words, a partial object over its English defaults ([rule 8](#rules-every-component-keeps)) |
| `title` | On `Dialog`, `Sheet`, `Panel` and `NodeBox`, the heading that also names it, and on `Disclosure` the header button's words; elsewhere the native hover tooltip |
| `actions` | A slot at the far end of a header, or the foot of a dialog |
| `open`, `onClose` | Shown or not, held by the app; `onClose` asks the app to set `open` to false |
| `className` | Added to the component's own `pb-` class, never replacing it |

Components built on a native element (`Button`, `TextInput`, `Select`, `Checkbox`, `Switch`, `Field`,
`Splitter`, `Toolbar`, `ButtonGroup`, `Panel`, `Spinner`, `ThemeSwitch`, `Disclosure` to its root `div`, and `RadioGroup` to its fieldset) pass
every other native prop through, `ref` included (React 19's `ref` as a prop).

## Icons (`/icons`)

The icon set: about 120 `<Name>Glyph` components, each a Lucide icon drawn on the glyph grid
([F50](foundations.md#glyphs)), hidden from screen readers unless named by `title`. How an icon
draws, how it is named, and every icon: [`icons.md`](icons.md). It is the lowest layer; the others
draw with it.

## Primitives (`/primitives`)

### Actions

**`Button`**: a push button. `tone?: "neutral" | "primary" | "danger"` (neutral by default; one
primary per view), `size?`, `busy?`, `busyLabel?`, plus native button props.

- `type` defaults to `"button"`, so a button in a form never submits it unless asked
  (`type="submit"`).
- **Busy** shows a `Spinner` over the words, which stay in place so the width holds and the
  accessible name is kept. The button says `aria-busy` and `aria-disabled` and ignores presses (a
  busy submit button does not submit), but stays focusable, so focus is not lost while a request
  is on its way.
- **`busyLabel`** (a string, such as "Saving") is shown beside the spinner while busy, in place of
  the words, and names the button then. Both labels share one grid cell, the one not shown hidden
  from sight and from the name, so the width is the wider label's and does not jump either way. A
  polite live region beside the button, there from the start, says the busy words when it turns
  busy and empties when it is done; the focus stays on the button throughout. Without it (or with
  an empty one) nothing is announced and busy is as above. A button named by `aria-label` has no
  words to swap, so the busy label names it while busy instead of being shown.
- `aria-pressed` draws it in the accent on the sunken face: a toggle.
- Disabled drops the tone. On touch it is at least 36 px tall.

**`IconButton`**: a square glyph button on `Button`'s rules (`tone`, `size`, `busy`, `busyLabel`,
pressed). `label` (required) is its accessible name and, unless `title` is given, its tooltip;
`children` is the glyph (an icon of the [set](icons.md), an app's own [`Glyph`](#actions), or an
app's character, set in the same 16 px box at 16 px), hidden from screen readers. A delete action's
is `DeleteGlyph`, the trash ([`icons.md`](icons.md#one-meaning-one-icon)). A glyph has no words to swap, so while busy a
`busyLabel` becomes its name and (unless `title` is given) its tooltip, and is announced as on
`Button`; the spinner covers the glyph as without one. 28 px (22 px when `sm`), borderless until
hovered, pressed or toned; 36 px on touch, edged in `--pb-line-strong` at rest there (not when
disabled), as nothing hovers ([F40](foundations.md#density-and-touch)); 40 px in a `ToolGroup`,
whose frame is the edge.

**`ButtonGroup`**: buttons joined as one control (a node's run actions, a view's segmented choice),
drawn edge to edge, their shared edges overlapping by the 1 px line and only the group's two ends
rounded. `label` (required: the group's name), `orientation?: "horizontal" | "vertical"` (a row,
the default, or a column), `children` (the app's `Button`s or `IconButton`s), or, for a segmented
choice of one, `options: { value, label, name?, title?, disabled? }[]` (each drawn as a `Button`;
`label` is its words or a glyph, `name` its accessible name when the label is a glyph alone) with
`value` (the pressed option's value; one no option has presses none), `onChange?(value)` and
`size?` (the options' size); given `options`, `children` are not drawn. Native `div` props pass
through, `ref` included.

- **One tab stop:** it is a `role="toolbar"` with `Toolbar`'s roving tab stop and keys (the
  arrows, swapped in right-to-left text, wrapping; Home and End; disabled buttons passed over;
  the button focused last keeps the stop), so a screen reader says the arrow keys work. A
  segmented group gives the stop to the pressed option until another button has had the focus.
- **Segmented:** each option says `aria-pressed`, `true` on the `value`'s, drawn as a pressed
  `Button` (the accent on the sunken face). A press on another asks `onChange` and nothing changes
  until the app passes the new `value`; a press on the pressed one asks nothing, so one stays
  picked. The arrows move the focus, never the choice (as a toolbar's toggle buttons, not a radio
  group's arrows); Space or Enter picks.
- **Look:** the button hovered, pressed or focused is lifted over its neighbours, so its edge and
  its 2 px focus ring are whole. An `IconButton` in a group has `Button`'s face and edge at rest,
  as its neighbours do. A pressed button that is disabled keeps the accent on the sunken face (its edge the
  disabled one), so a choice the person cannot change here still shows. Corners and the overlap are logical, so right-to-left text mirrors the
  group. On touch each button is at least 36 px tall, as every `Button`. Under forced colours a
  pressed button is outlined in `Highlight` inside its edge, so the choice does not rest on the
  face the system replaced; disabled, its words are `GrayText` and the outline stays.

**`EntityLink`**: a reference to another thing (a wire's ends, the thing a toast is about, a row in
a list of uses): a button drawn as a link in a chip, naming the thing, that asks the app to select
it. `children` (the thing's name, which names the button), `onSelect?()` (called on a press, unless
an `onClick` prevented it; what selecting means, such as showing the thing on the canvas, is the
app's), `icon?` (a glyph of the [icon set](icons.md) before the name, hidden from screen readers),
`font?: "ui" | "code"` (the name's face: code for a name written as code; open, others draw as
ui), plus native button props (`type` is `"button"` by default; `ref`, `title` and `disabled` pass
through).

- **Keyboard:** the button's own: it is in the Tab order, and Enter and Space press it.
- **Inline:** it takes the size and line height of the text around it, so it sits in a sentence,
  a toast or a `KeyValue` value; a long name wraps inside the chip, never past its column.
- **Look:** the name in the accent on the sunken surface, edged in the line; hovered, the name is
  underlined and the edge turns to the accent. The 2 px accent focus ring sits 1 px clear. Disabled
  (a thing that is gone) is muted and takes no press. Under forced colours it is drawn in
  `LinkText` (`GrayText` when disabled).
- **Touch:** its hit area grows to a full 36 px target round the chip while the chip keeps its size
  in the line ([F38](foundations.md#density-and-touch)).

**`CopyButton`**: copies a text to the clipboard (a code the person types elsewhere, an id, an
address): an `IconButton` drawing `ClipboardGlyph`. `text` (what a press copies), `target?` (a ref
to the element that shows the text), `onCopy?(outcome)` (after each press: `"copied"`,
`"selected"` or `"refused"`), `copiedFor?` (ms the check mark shows; `COPIED_FOR_MS`, 2000, by
default), `labels?`, plus `IconButton`'s props but its `label` and busy (`size`, `tone`, `title`,
`disabled` and `ref` pass through; an `onClick` that prevents the press stops the copy).

- **A press** writes `text` with `navigator.clipboard.writeText`. Once it is written the glyph turns
  to `CheckGlyph` in `--pb-ok` for `copiedFor` (the shape says it, not the colour alone; under
  forced colours the mark is `ButtonText`), and a polite live region beside the button, there from
  the start and emptied at each press so the same words are said again, says `copied`. The
  button's name stays the same throughout, so the focus on it is not renamed.
- **Refused:** where there is no clipboard (an insecure page) or it refuses (no permission), the
  text in `target` is selected instead (an input's or textarea's value, focused; any other
  element's contents), so the person can copy it with the keyboard, and the region says
  `selected`. With no `target` it says `refused`.
- **Keyboard and touch** are `IconButton`'s: in the Tab order, Enter and Space press it, 36 px on
  touch.
- **`labels`** (`CopyButtonLabels`, `defaultCopyButtonLabels`): `copy` (its name and tooltip:
  "Copy"), `copied` ("Copied"), `selected` ("Could not copy; the text is selected, so copy it with
  the keyboard"), `refused` ("Could not copy").

**`CloseGlyph`**: the close glyph, a cross in the current text colour, hidden from screen readers.
It is the one look for Close (what the person opened: a dialog, a sheet, the inspector) and Dismiss
(news that came by itself: a banner, a toast), always as the child of an `IconButton` named by the
word ([U30](ux-rules.md#words)); `Dialog`, `Sheet`, `Banner` and `Toaster` draw theirs with it. It is
the icon set's (Lucide's `x`, [`icons.md`](icons.md)), offered from `/primitives` beside
`IconButton` as well as from `/icons`: the same component.

**`Glyph`**: the one glyph grid ([F50](foundations.md#glyphs)), for patchbay's glyphs and an app's own:
an SVG 16 px square (`viewBox="0 0 16 16"`) whose `children`, its shapes, lie within the middle 12 px
(2 to 14), stroked at 1.75 with round caps and joins in the current text colour, no fill unless a shape
gives one, hidden from screen readers and never focused; `className` is added to its own `pb-glyph`,
and other native `svg` props pass through. `GLYPH_BOX` (16), `GLYPH_DRAWN` (12) and `GLYPH_STROKE`
(1.75) are its sizes. It does not shrink in a row of words. It is for an app's own glyph, one the
[icon set](icons.md) lacks; patchbay's own glyphs (the close glyph, the theme switch's, a diff's
fold chevron, the drawer's chevron, the canvas tools, WarnMark, the severity marks) are the set's,
at the same box and stroke ([F51](foundations.md#glyphs)). An app's text glyph in an `IconButton` or a
`ToolGroup` is set at 16 px, the same box.

**`ThemeSwitch`**: one button that cycles system, light and dark, drawn as a neutral `Button`
(its face, hover, focus ring, touch height and forced colours). `choice`, `onChoose(next)`,
`labels?` (its words, [rule 8](#rules-every-component-keeps): `theme`, `system`, `light`, `dark`,
`systemHint`, `next`; `defaultThemeSwitchLabels`). It shows an icon (`ContrastGlyph`) and the choice's word; its
name is "Theme: dark", its tooltip says the choice and the one a press moves to, "Theme: light, next: dark"
(`themeSwitchTitle`). Below 600 px the
word gives way to the icon alone. 36 px on touch. The choice is the app's, kept by
[`useTheme`](#usetheme); a press asks for `nextTheme(choice)`, the hooks layer's cycle, so the
switch and the hook share one order.

### State

**`Pill`**: a state as a dot and its word, both in the state's tone, so the state never rests on
colour alone (a node's state). `tone: "ok" | "warn" | "err" | "quiet" | "off" | "accent" | "muted"`
(open: any other string is drawn as `muted`), `label` (the word), `pulse?` (the dot pulses, never
the word, while the state is on its way; still under reduced motion), `title?`, `detail?` (a slot
after the word in code type: a failure's code). Under forced colours the dot keeps its shape in the
system's text colour.

**`Badge`**: a short word or count in a chip of its tone. `tone` (`Pill`'s tones, plus the changes
`"added" | "removed" | "renamed" | "changed"`, drawn in `--pb-added`, `--pb-removed`,
`--pb-renamed` and `--pb-warn`; open: any other string is drawn neutrally), `variant?:
"outlined" | "filled"`, `children`, `title?`.

- Outlined (the default): text and border in the tone on the sunken surface; warn, err and changed
  on their soft surfaces. A tone it does not know has its words in `--pb-muted` and its border in
  `--pb-line-strong` ([F7](foundations.md#tones)); `off` has a plain line.
- Filled: the tone's colour as the fill, the words in `--pb-on-strong`, for a fact that must stand
  out. A tone it does not know is filled with `--pb-muted`. Under forced colours the fill gives way
  to the border, which stays.

**`WarnMark`**: the icon set's warning, `WarningGlyph`, outlined in `--pb-warn`, for something that
rose lately, beside a badge's words. It is the glyph box (`--pb-glyph`, 16 px), as every icon is, so
it matches the set beside it. `label` is what a screen reader reads in its place (the icon is
hidden); `title?` is the hover text; `className` is added to its own `pb-warn-mark`. Under forced
colours the icon is the system's text colour.

**`Spinner`**: the busy mark, an open ring in the current text colour, turning once per
`--pb-motion-spin` and still under reduced motion. Without `label` it is decoration, hidden from
screen readers (as inside a busy `Button`); with one it is a `role="status"` that announces it,
drawn empty in the commit that adds it and given its label in the next
([U42](ux-rules.md#feedback)). A label that goes takes the region with it, and one that comes
back brings it back empty first; to say more than one thing over time, keep the Spinner mounted
and change its label.

### Text and facts

**`SectionTitle`**: a section's heading with its `actions?` slot at the far end. `children`,
`level?` (h2 to h6, h3 by default).

**`KeyValue`**: facts as a `<dl>`, keys and values side by side. `rows: { key, value, tone?,
title?, aside?, keyFont? }[]` (a row's `tone`, one of `Pill`'s seven, colours its value and adds a
dot before it, as `Pill`'s, hidden from screen readers; one it does not know draws both in
`--pb-muted`; its `title` is the key's tooltip; two rows may share a key), `label?` (the list's
name when no heading gives one). Under forced colours the dot keeps its shape in the system's text
colour.

- **`aside`** is a trailing slot after the value (a recent change beside a running total, a unit, a
  small action): a second `<dd>` of the key, read after the value. While any row has one the list
  has a third column at the inline end (`data-aside` on the list), the asides lined up in it in
  `--pb-muted` (a value's tone does not reach them; content of the app's own, such as a `Badge`,
  keeps its look), and a row without one leaves its cell empty. A list with no asides is drawn as
  before.
- **`keyFont?: "ui" | "code"`** sets the key's face: code for a name written as code, one the app
  has no words for (open: others draw as ui).

**`RelativeTime`**: a time said from now, "3 minutes ago", "in 5 seconds", or as a duration, "for
3 minutes" (a state's age, when a thing last happened). `time` (a `Date`, ms since the epoch, or a
string `Date` parses), `mode?: "ago" | "for"` (`ago` by default; open: others are said as `ago`),
`now?` (ms since the epoch, for an app that ticks its own clock), `locale?` (a BCP 47 tag; the
browser's by default), `unitDisplay?: "long" | "short" | "narrow"` (`long` by default: "3 minutes",
"3 min", "3m"), `labels?`. Native `<time>` props pass through, `ref` included.

- **Drawn** as a native `<time>`: its `datetime` is the time in ISO 8601 and its `title` (unless the
  app gives one) the absolute time in full, so hovering says when, and the text is the words alone,
  in the text around it's face and size, on one line, its digits of one width so a ticking number
  does not shift what follows.
- **The words** are said in the largest whole unit (seconds under a minute, then minutes, hours and
  days), truncated toward zero: 90 seconds ago is "1 minute ago". A time that is not a time draws an
  empty `<time>`.
- **It follows the clock** on its own: every second while the time is under an hour away, every
  minute after. The timers are shared: every `RelativeTime` that ticks at the same period listens
  to one timer, started with the first and stopped with the last, so a list of five hundred runs
  one or two. Given `now`, none runs and the words follow the app's `now`. The text is not a live
  region: a screen reader reads it when it reaches it, not each second.
- **`labels`** (`RelativeTimeLabels`, `defaultRelativeTimeLabels`): `ago(value, unit, options)`
  (the signed span, negative in the past; `Intl.RelativeTimeFormat` with `numeric: "auto"`, so 0
  is "now" and -1 day "yesterday"), `since(value, unit, options)` ("for " and
  `Intl.NumberFormat`'s unit) and `absolute(time, options)` (`Intl.DateTimeFormat`'s medium date
  and time), each told `{ locale, unitDisplay }`. `relativeTimeParts(ms)` is the unit rule, for an
  app that says a span elsewhere.

### Forms

**`Field`**: a labelled control. `label`, `error?`, `hint?`, `layout?: "stacked" | "inline"`
(inline puts the label in a 130 px column beside the control), `children` (one control element).
It wires the control itself: the control gets an id the `<label>` points at (its own, if it has
one), `aria-describedby` naming the hint and the error after any ids it already has, and
`aria-invalid` while there is an error ("", `null` and `false` count as none). The error is not a
live region, so it is not announced on every keystroke. The control must pass `id` and `aria-*`
props on to its native element, as `TextInput`, `Select` and `Checkbox` do
(`FieldControlProps`).

**`TextInput`**, **`Select`**: a native `<input>` (type `"text"` by default) and `<select>`, every
native prop passed through. `font?: "ui" | "code"` sets the face (code for values written as
code). `aria-invalid` draws the error-tone border; disabled and read-only are sunken. `Select`
keeps the platform's own arrow and list. On touch both are 16 px text and at least 36 px tall.

**`Checkbox`**: a native checkbox ticked in the accent. `label?` wraps it in its own `<label>`, so
a press on the words ticks it; without one, name it by a `Field` or `aria-label`.
`indeterminate?` (read as "mixed") is a prop, since HTML has it only as a DOM property. On touch the
row is at least 36 px tall, with a 20 px box and 16 px words.

**`RadioGroup`**: a choice of one, as native radios under a legend in one `<fieldset
role="radiogroup">`. `legend` (its name), `legendHidden?` (the legend kept for screen readers
only), `options: { value, label, title?, disabled? }[]`, `value` (the picked option's value; one
no option has picks none), `onChange(value)`, `name?` (the radios' shared name; its own by
default), `layout?: "stacked" | "inline"` (one option a row, or side by side and wrapping; others
stack), `hint?`, `error?`.

- **Controlled:** a press asks `onChange` and changes nothing until the app passes the new
  `value`.
- **Keyboard:** the browser's own: the group is one tab stop, and the arrow keys move the pick.
- The hint and error are wired as `Field` wires a control's: `aria-describedby` names them (after
  any ids it already has) and `aria-invalid` marks the group while there is an error ("" counts as
  none). The radios are picked in the accent, and edged in the error tone while invalid.
- `disabled` on the group disables every option. On touch each row is at least 36 px tall, with a
  20 px radio and 16 px words.

**`Switch`**: an on/off toggle that acts at once, as a setting does: a `<button role="switch">` whose state is
`aria-checked`, distinct from a `Checkbox`, which is a choice a form keeps until it is sent (WAI-ARIA's
switch pattern). `checked` (the app's), `onChange?(checked)` (asks for the other state; it changes
when the app passes it back), `label?` (the words beside it, a `<label>` for the button, so they
name it and a press on them turns it; without them, name it by a `Field` or `aria-label`),
`showState?` (the state's word after the track, `labels.on` or `labels.off`, hidden from screen
readers, which read `aria-checked`), `labels?` (`on`, `off`; `defaultSwitchLabels`), plus native
button props (`type` is `"button"` by default; `id` and `aria-*` reach the button, so a `Field`
wires it; an `onClick` that calls `preventDefault` keeps the state).

- **Keyboard:** the button's own: Space and Enter turn it.
- **Look:** a 32 by 18 px pill track with a 12 px thumb, at the inline start while off (in
  `--pb-muted` on `--pb-sunken`) and the inline end while on (in `--pb-on-strong` on the track
  filled in `--pb-accent`), so the state is the thumb's side as well as the fill, never colour
  alone; in right-to-left text on is to the left. The thumb slides at `--pb-motion-fast` (at once
  under reduced motion). Disabled mutes the words and draws the track empty, the thumb still on its
  side. The focus ring is round the track, 2 px in the accent.
- **Touch:** at least 36 px tall, with 16 px words. **Forced colours:** the track edged in
  `CanvasText` and filled in `Highlight` while on, the thumb in `CanvasText` (`HighlightText` while
  on), `GrayText` when disabled.

### Range controls

A value moved along a range: `Fader` (a linear slider) and `Knob` (a rotary control) share their
props, their taper and their gesture; `NumberStepper` shares the gesture's callbacks. The value is
the app's (rule 5): a control shows `value` and asks for a new one through its callbacks, so an app
that never passes the new value back sees nothing move.

| Prop | What it is |
|---|---|
| `value` | The value, the app's |
| `min?`, `max?` | The range's ends; 0 and 1 by default |
| `taper?` | How the travel maps to the value: `"linear"` (the default), `"log"`, `"db"`, or a `RangeCurve` of the app's own ([the taper](#the-taper)) |
| `decimals?` | The places the value is rounded to, sent at and shown at; 2 by default |
| `unit?` | Written after the value, with a space ("-3.5 dB") |
| `minIsSilence?` | The min end is silence: shown and read as `labels.silence` (`"-∞"`) and the unit, not its number |
| `resetValue?` | What a double-click, an Alt-press, Delete or Backspace resets the value to; without it there is no reset, and those keys and that press are not the control's |
| `disabled?` | No focus, no keys, no pointer; drawn muted |
| `readOnly?` | Focusable and read (`aria-readonly`), never changed: the keys are marked handled but move nothing |
| `reason?` | Why it is disabled or read-only: the control's tooltip and a description its input names (`aria-describedby`), so a screen reader reads it |
| `touchScroll?` | A touch swipe across the drag's axis scrolls the page, and the drag takes its own axis alone; true by default. False, the control takes every touch (below, **Touch**) |
| `onBegin?`, `onChange?`, `onEnd?`, `onCancel?` | The gesture ([range gestures](#range-gestures)) |
| `labels?` | Its words ([rule 8](#rules-every-component-keeps)): `silence` (`"-∞"`), in `defaultFaderLabels` and `defaultKnobLabels` |

Each is drawn over a native `<input type="range">` laid on its drawn surface: unseen and passing
the pointer through (the surface takes it), but where a screen reader's touch finds it, and taking
the focus, the keys and a screen reader's adjustments (a swipe is a step, as an arrow is). Its own
scale is the travel in thousandths (`RANGE_INPUT_SCALE`, 1000); its words, `aria-valuetext`, are
the value's ("-3.5 dB"), so a screen reader reads the value and never the travel. The value's words
on screen are hidden from screen readers, which read the input's.

- **Keys** (the WAI-ARIA slider's): an arrow steps 1 % of the travel, 0.1 % with Shift; Page Up and
  Page Down 10 %; Home the min and End the max; a step is at least one place's unit, so it never
  rounds back to where it was. Up and Right are more; in right-to-left text a horizontal `Fader`'s
  Left is more, as its min is at the right (a `Knob` turns clockwise in any direction, so its Right
  stays more). Enter ends a gesture the keys began; Delete and Backspace reset to `resetValue`.
  Each key it takes is marked handled (`preventDefault`), so the canvas and the app's shortcuts
  leave it alone ([U14](ux-rules.md#focus-and-keyboard)); an app in a canvas marks the control
  `nokey` as well ([U11](ux-rules.md#focus-and-keyboard)), as `NodeBox`'s controls row does.
- **Wheel:** over the surface (the track, the dial) of a focused control, the wheel steps it as Up
  and Down do: up is more, a step is an arrow's (1 % of the travel, 0.1 % with Shift, at least one
  place's unit), and the event is marked handled, so the page does not scroll. Where a browser turns
  a Shift-wheel sideways, its sideways delta counts the same way (left is more). A step is
  `RANGE_WHEEL_STEP_PX` (100) of the wheel's pixels, a mouse notch in Chromium and Safari; three
  lines (Firefox's notch); a tenth of a page. A touchpad's small deltas add up to a step, and what
  is left is dropped when the wheel turns the other way or the focus leaves (`rangeWheelSteps(event)`
  is the rule, pure). The steps are the keys' gesture: the first begins it, Enter or the focus
  leaving ends it, Escape cancels it, so there is no timer and a burst of ticks is one gesture. Over
  a control that is not focused, or a read-only one, and with Ctrl or Meta held (the browser's
  zoom), the wheel is the page's. During a drag the wheel is marked handled and moves nothing.
- **Pointer:** a press focuses the input, captures the pointer and begins a gesture; the release
  (or a lost capture) ends it. A cancelled one (`pointercancel`: the browser took the pointer over,
  as when a touch becomes a pan of the page) cancels the gesture, as Escape does: `onCancel` with
  the start value, no `onEnd`. A double-click resets to `resetValue`, as a gesture of its own
  (begin, change, end). An Alt-press (Option on a Mac) resets to it as Delete does, in the keys'
  gesture (begin, change; Enter or the focus leaving ends it, Escape cancels it), focusing the input
  and starting no drag; without a `resetValue` it does nothing.
- **Escape** cancels a held gesture (a drag included, which lets go of the pointer) and is marked
  handled ([U19](ux-rules.md#escape)); with no gesture held it is not the control's, and goes on to
  whatever closes next.
- **Touch:** with `touchScroll` (the default) the drag claims its own axis alone and leaves the
  other to the page: a horizontal `Fader`'s surface is `touch-action: pan-y`, so a vertical swipe
  over it scrolls the page; a vertical `Fader`'s and a `Knob`'s (whose drag is vertical) `pan-x`.
  When the browser takes a touch for its pan it cancels the press (`pointercancel`), and the
  gesture is cancelled, so the value the press jumped to goes back. With `touchScroll={false}` the
  surface is `touch-action: none` and takes every touch, so a drag never scrolls the page (a
  control on a canvas that pans itself, or in a page that does not scroll). **Reduced motion:** nothing animates but the thumb's hover colour, at `--pb-motion-fast`.
  **Forced colours:** the fill or arc in `Highlight`, the track in `CanvasText` (`GrayText` when
  disabled or read-only), the focus ring in `CanvasText`, with `forced-color-adjust: none` on the
  drawing, whose fills would otherwise be lost ([U73](ux-rules.md#forced-colours)); as a native
  slider's, the value's fill is in `Highlight`.

#### `Fader`

A linear slider: a sunken track, filled in the accent from its min end to a raised thumb, and the
value's words beside it. Besides the shared props: `label?` (its accessible name, when no `Field`
or `aria-labelledby` names it), `orientation?: "horizontal" | "vertical"` (open; horizontal, the
min at the inline start, by default; vertical puts the min at the bottom and the words under a
120 px track), `showValue?` (the words beside the track, true by default), and `id`,
`aria-describedby`, `aria-invalid` and `aria-labelledby`, which reach the input, so a `Field` wires
it as it wires a `TextInput` (`FieldControlProps`). `className` and `style` reach the root.

- A press on the track moves the thumb to the pointer, and a drag follows it.
- Read-only draws the fill and thumb in `--pb-muted`; disabled in `--pb-line-strong`, with muted
  words. The reason is shown under the track as well, in `--pb-muted`.
- It fills its container's width (at least 80 px for the track). Logical properties throughout, so
  in right-to-left text its min end is at the right ([U68](ux-rules.md#right-to-left)); the
  direction is read at a key press and at each pointer move ([U69](ux-rules.md#right-to-left)).
- **Touch:** the surface is at least 36 px across the track, and the thumb grows from 14 to 18 px.
- **Focus:** the ring is drawn on the thumb, 2 px in the accent, while the input has
  `:focus-visible`.

```tsx
<Field label="Level">
  <Fader value={level} min={-80} max={12} taper="db" decimals={1} unit="dB" minIsSilence resetValue={0}
    onBegin={hold} onChange={setLevel} onEnd={commit} onCancel={setLevel} />
</Field>
```

#### `Knob`

A rotary control: its name, a 28 px dial (`--pb-control`) and the value's words, stacked. The dial
is a ring whose arc sweeps 270° clockwise from the lower left (the min) to the lower right (the
max), filled in the accent up to the value, round a raised face with a pointer at the value.
Besides the shared props: `label` (required: its accessible name, shown above the dial),
`labelHidden?` (the name kept for screen readers only), `showValue?` (the words under the dial,
true by default), and `id` and `aria-describedby`, which reach the input. `className` and `style`
reach the root.

- A vertical drag turns it: up is more, the whole travel in 200 px (`KNOB_DRAG_PX`), ten times
  finer with Shift. A press does not jump to the pointer.
- It turns clockwise whatever the text direction: the dial is not mirrored.
- Read-only draws the arc in `--pb-muted`; disabled draws no arc, the pointer and words muted.
  There is no room to show the reason: it is the tooltip (`"<label>: <reason>"`; otherwise the
  tooltip is the name and the value) and the input's description.
- **Touch:** the dial keeps its drawn size, as it sits in fixed rows (a node box's controls row);
  its hit area grows to the 36 px touch target round it.
- **Focus:** the ring is drawn round the dial, 2 px in the accent and 2 px clear.

#### `NumberStepper`

A number field with steppers: a `TextInput` that is a WAI-ARIA spinbutton (`role="spinbutton"`,
`aria-valuenow`, `aria-valuemin`, `aria-valuemax`, and `aria-valuetext` with the unit) between a
minus (`RemoveGlyph`) and a plus (`AddGlyph`) `IconButton`, its unit after it. `value`, `min?` and
`max?` (none, no bound), `step?` (1 by default), `decimals?` (the places it rounds to and shows;
by default the step's), `unit?`, `disabled?`, `readOnly?`, `reason?` (shown under it, its tooltip
and the field's description, while disabled or read-only), `label?` (its accessible name, when no
`Field` or `aria-labelledby` names it), `labels?` (its words: `decrease`, `increase`, the
steppers' names; `defaultNumberStepperLabels`), the gesture's callbacks
([range gestures](#range-gestures)), and `id`, `aria-describedby` and `aria-invalid`, which reach
the field, so a `Field` wires it.

- **Keys** (the spinbutton's): Up and Down step by `step`, ten steps with Shift; Page Up and Page
  Down ten steps; Home and End go to `min` and `max` when there are any. The first begins a
  gesture, the focus leaving or Enter ends it, Escape cancels it.
- **Typing** is a draft of the field's own, which begins a gesture: Enter sends it (rounded to the
  places, clamped to the range) and ends the gesture; a draft that is no number is refused on
  Enter, the field marked `aria-invalid` until it changes, and dropped when the focus leaves, so
  only a number is ever sent. A point or a comma marks the decimals. A step from a draft that is a
  number steps from it. Escape drops the draft as it cancels.
- **Steppers** are pressed, not tabbed to (`tabIndex={-1}`, as the arrows do their work): a press
  keeps the focus where it is, and is a step within the field's held gesture, or else a gesture of
  its own (begin, change, end). A stepper is disabled at its end of the range.
- Values are not snapped to the step: a step adds it to the value as it is.
- **Touch:** the field and the steppers are 36 px tall (theirs, as `TextInput` and `IconButton`).

#### The taper

The taper maps the travel (0 at the min end, 1 at the max end) to the value and back, so a control
moves evenly along the curve its value follows. Pure functions, exported beside the controls, which
an app may use to place its own ticks: `rangeValueAt(spec, travel)`, `rangeTravelOf(spec, value)`,
`rangeRounded(spec, value)` (rounded half away from zero to the places, clamped), `rangeValueText(spec,
value, silence)` (the words), `decimalPlaces(value)` (the places a number is written with, as
`NumberStepper` counts its step's) and `rangeValueAfterKey(spec, value, key, shift, mirrored?)` (a key's
step), on a `RangeSpec` (`min`, `max`, `taper?`, `decimals?`, `unit?`, `minIsSilence?`).

| Taper | Maps |
|---|---|
| `linear` | Evenly |
| `log` | By even ratios (the middle of 20 to 20 000 is 632): only on a range above zero, linear otherwise |
| `db` | A fader law for a value in decibels, straight between the points of `DB_TAPER_POINTS`: -60 at a tenth of the travel, -40, -20, -10, and 0 at three quarters. A point at or below the min, or above the max, is left out; on a range that ends at a point (a max of 0) the points up to it are stretched over the whole travel |
| a `RangeCurve` | The app's own: `{ valueAt(travel, min, max), travelOf(value, min, max) }`, inverses of each other; their results are clamped to the range |
| any other name | Linear, as an enum is open ([rule 2](#rules-every-component-keeps)) |

#### Range gestures

One gesture at a time, its callbacks (`RangeGestureCallbacks`) each given the value it is about:

| Callback | When |
|---|---|
| `onBegin(value)` | A press on the surface, the first key or wheel step that steps (or a screen reader's first adjustment), or a reset: the value it begins at |
| `onChange(value)` | Each new value, already rounded to the places and clamped; never twice the same |
| `onEnd(value)` | The pointer's release; for a gesture the keys, the wheel or an Alt-press began, the focus leaving or Enter. Also when the control becomes disabled or read-only, or unmounts, so a gesture is never left open |
| `onCancel(startValue)` | Escape, or the browser taking the pointer over (`pointercancel`): the value the gesture began at, which the app shows again (the control does not call `onChange` for it); no `onEnd` follows |

A press during a gesture the keys began takes it on, and its release ends it. The callbacks suit an
app that sends a value many times a second while a hand holds it and commits once at the end
(`onBegin` opens the hold, `onEnd` commits it, `onCancel` drops it), and an app that only wants the
value, which passes `onChange` alone.

### Layout

**`Panel`**: a region with an optional header (its `title?` and `actions?`) over a body that
scrolls on its own. `level?` (h1 to h6, h2 by default) is the title's heading. The title names the
region (an `aria-label` the app gives wins); with neither title nor actions there is no header. It
draws no outer border: the layout that places it draws its edges. While the body overflows it is a
tab stop (with an inset focus ring), so the keyboard can scroll it; a short body adds none.
`useScrollFocus(ref)` is that rule as a hook, for any box of an app's (or a composite's) that
scrolls: it makes the box a tab stop exactly while its content overflows, watching its size and its
content.

**`Disclosure`**: a collapsible section, WAI-ARIA's disclosure pattern: a header button that shows
or hides the body below it (a form's less-used settings, a family of rows). `title` (the button's
words, which name it), `open?` with `onOpen?(open)` (held by the app: a press asks for the other
state and nothing changes until the app passes it), `defaultOpen?` (without `open` the section
holds its own state, closed by default, and still tells `onOpen`), `level?` (h2 to h6: the button
inside a heading of that level, as an accordion's; left out, the button stands alone), `actions?`
(a slot at the header's far end, outside the button, so its controls keep their own names: a count,
a reset), `children` (the body), plus native `div` props on its root.

- **Keyboard:** the button's own: Enter and Space turn it. It says `aria-expanded` and
  `aria-controls`, naming the body.
- **The body stays mounted while closed**, hidden (`hidden`), so a draft or a scroll in it is kept;
  it lines up with the words, past the chevron.
- **Look:** the icon set's `ChevronRightGlyph` before the words (in 600 weight), pointing to the
  inline end while closed (left in right-to-left text, mirrored by `:dir(rtl)`) and down while
  open, turning at `--pb-motion-fast` (at once under reduced motion). The button fills the row,
  sunken on hover, with the 2 px accent focus ring (`CanvasText` under forced colours). On touch it
  is at least 36 px tall, with 16 px words.

**`Splitter`**: a pane's resize handle, a WAI-ARIA separator. `orientation: "vertical" |
"horizontal"` (a vertical bar resizes a width), `value`, `min`, `max` (px), `onChange(px)` (whole
px within the bounds, called only when the size changes), `label` (required: "Resize the
inspector"), `edge?: "start" | "end"` (which edge of the pane it sits on, `start` by default),
`step?` (px per arrow key, 16 by default).

- **`edge` is logical.** A vertical splitter's start is the pane's inline start, the left edge in
  left-to-right text and the right edge in right-to-left text, and its end the other; a horizontal
  one's start is the top. Moving outward, away from the pane, grows it: on the start edge in
  left-to-right text, left or up; in right-to-left text a vertical one mirrors, so right grows it
  on the start edge and left on the end edge. The direction is the element's own
  (`getComputedStyle(el).direction`), read when a key is pressed or a drag starts, so a page that
  changes `dir` is followed at once.
- **Keyboard:** the arrow pointing outward adds a step, the opposite one takes one away; Home goes
  to `min`, End to `max`. Keys with Ctrl, Alt or Meta are left alone.
- **Pointer:** the main button drags it, with pointer capture; it takes the focus and has
  `data-dragging` while dragging.
- **Look:** transparent until hovered, focused or dragged, when the bar fills in the accent. Focus
  also draws the 2 px accent ring, 1 px clear of the bar ([U1](ux-rules.md#focus-and-keyboard)).
  On touch, where nothing hovers, it draws its grip at rest: a 4 by 32 px bar in
  `--pb-line-strong` across its middle, gone while it fills
  ([F40](foundations.md#density-and-touch)).
- It sits absolutely on one edge of its positioned parent, placed with logical properties
  (`inset-inline-start`, `inset-block-end`). The bar is 6 px; on touch its hit area is 36 px.

**`Toolbar`**: a WAI-ARIA toolbar, a row (or column) of controls that is one tab stop. `label`
(required), `orientation?: "horizontal" | "vertical"`.

- **Keyboard:** the arrows (left and right, or up and down when vertical; swapped in right-to-left
  text) move between items and wrap at the ends; Home and End go to the first and last. A text
  field inside keeps its own arrow keys; keys with a modifier are ignored; a toolbar nested inside
  keeps its own items.
- **Roving tab stop:** the toolbar sets its items' `tabIndex` itself (an item's own is overwritten).
  The item focused last, by key or by pointer, keeps the stop, and it is kept as items come, go or
  are disabled.
- Items are its enabled buttons, links, inputs, selects and text areas, and elements with role
  button, checkbox, radio, menuitem or switch. `ButtonGroup` shares this roving tab stop and these keys.

**`ToolGroup`**: a `Toolbar` drawn as one raised, edged, shadowed frame of square tools, as a
canvas's zoom, fit and minimap. Its tools are `IconButton`s (or plain buttons named by
`aria-label`); a pressed one is drawn in the accent. 28 px tools, 40 px on touch.

### Overlays

**`Dialog`**: a modal dialog over a scrim, in a portal on `<body>`. `open`, `onClose`, `title`
(also its name), `children`, `actions?` (a row at its foot), `labels?` (its words, [rule
8](#rules-every-component-keeps): `close`, the close button's name, "Close").

- Opening focuses a control the content focused itself (`autoFocus`), else the body's first
  control, else the dialog. Closing gives focus back to what had it.
- Tab and Shift+Tab stay inside, and focus that wanders out is brought back; with several open,
  only the topmost keeps it.
- Escape (not passed on to the page), the close button, and a press that starts on the scrim call
  `onClose`.
- The body is a tab stop of its own, so a long one scrolls from the keyboard. At phone width the
  box takes the whole width less the gutters. It fades and rises in, still under reduced motion.

**`Sheet`**: a panel over its container's inline end (or start) edge, or rising from its bottom, as
an inspector on a narrow window or a phone. `open`, `onClose`, `side?: "end" | "start" | "bottom"`
(`end` by default), `title?` (or `label?`, its name without one), `actions?` (a slot in the header
row, at its far end before the close button), `children`, `width?` (an inline sheet's width in px,
held to 280–560 px and 48 px short of its container; 360 by default), `labels?` (its words, [rule
8](#rules-every-component-keeps): `close`, "Close").

- **`side` is logical**, as `Splitter`'s `edge` is: `end` is the container's inline end, the right
  edge in left-to-right text and the left edge in right-to-left text, and `start` the other. It is
  placed with logical properties (`inset-inline-end`, `border-inline-start`), so it follows the
  direction the browser lays its container out in, and slides in from the edge it is on.
- It is not modal: the page stays live, and opening it does not take the focus. Escape inside it
  and its close button call `onClose`; if it closes holding the focus, the focus goes back to where
  it came from.
- From the bottom it is the full width, at most 62 % of the height, rounded at the top and padded
  by the bottom safe-area inset.
- It is placed absolutely, so its container (the app's workspace) is positioned. The app chooses
  the side (the inline end below 760 px, the bottom below 600 px).

## Composites (`/composites`)

Composites are drawn with primitives: importing `/composites` loads `/primitives` and its
stylesheet too. Their own words come through `labels`, as the primitives' do ([rule
8](#rules-every-component-keeps)).

### News and state

**`Banner`**: a line of news across a pane or page (a conflict, a lost connection, a refused edit),
on a raised surface with a stripe in its tone at the start (warn and err on their soft surfaces).
`tone` ([`Pill`](#state)'s seven tones; open: one it does not know has its stripe in `--pb-line-strong`),
`children` (the news), `actions?` (a slot at its end: the buttons that act on it), `onDismiss?`
(shows a close button that calls it), `labels?` (its words, [rule 8](#rules-every-component-keeps):
`dismiss`, the close button's name, "Dismiss"), plus native `div` props.

- **What is read:** two visually hidden live regions inside the banner, a `role="status"` and a
  `role="alert"`, drawn empty when it mounts and given its words in the next commit, so a banner
  mounted with its words is read ([U42](ux-rules.md#feedback)). An `err` banner's words are in the
  alert, read at once; every other tone's in the status, read when the screen reader is free. A
  change of words is read in its region, and a change of tone moves them to the other. The banner
  itself is not a live region and takes no `role`.
- The words wrap and the actions drop under them in a narrow pane. The close button is the
  [`CloseGlyph`](#actions) on an `IconButton` named `labels.dismiss`, so it keeps a 36 px target on
  touch.

**`StatusWords`**: a short row of states, each a word in its tone, a dot between each two (a pane's
"2 errors · 1 warning · saved"). `items: { tone, label, title? }[]` (`Pill`'s seven tones, open:
one it does not know in `--pb-muted`), drawn in the order given, which is most urgent first, plus native `ul` props (name it with
`aria-label`).

- The list is one `aria-live="polite"` region (an app may pass another `aria-live`), so a screen
  reader reads a change when it is free; it stays in the page while empty, ready for the next
  change. The dots are drawn, not read.

**`Toaster`**: a stack of toasts, short news that comes and goes (a refused edit, a lost connection,
a saved file), each on a raised, shadowed surface with a stripe in its tone at the start, as
`Banner`'s. The queue is the app's ([`useToasts`](#usetoasts) holds one, and its `toasterProps`
are this component's props): `toasts: { id, tone, text, count?, action? }[]` (the shown ones,
oldest first; `Pill`'s seven tones, open, one it does not know drawn
with its stripe in `--pb-line-strong`; `text` any node; `action: { label, run }`), `more?` (how many older ones are
folded away), `onDismiss(id)`, `onHold?(held)`, `placement?`, `labels?` (its words, [rule
8](#rules-every-component-keeps): `region`, the region's name, "Notifications", which an
`aria-label` the app gives replaces; `dismiss`, "Dismiss"; `more(more)`, "and n more";
`count(count)`, "n times"), plus native `section` props.

- **Placement:** `"bottom-end"` (the default), `"bottom-start"`, `"bottom"`, `"top-end"`,
  `"top-start"` or `"top"` sit at that corner or edge of the nearest positioned container (the
  app's workspace), padded by the safe-area insets; start and end follow the text's direction.
  `"inline"`, and a placement it does not know, draws it in the flow where the app put it (inside
  a canvas's own panel). The newest is nearest the edge: last at the bottom, first at the top,
  in the reading order as on screen, with "and n more" at the far end. It is at most 420 px wide,
  and the container's width less the gutters on a phone. It draws nothing with no toasts but its
  two empty live regions, so keep it mounted.
- **Each toast** says its text, then `×n` when it was shown n times (read as ", n times"), then
  its action (a press runs it and dismisses the toast) and its Dismiss button, the
  [`CloseGlyph`](#actions) on an `IconButton` named `labels.dismiss` (also its tooltip), which the
  text describes, so several read apart.
- **What is read:** two visually hidden live regions beside the stack, there before any toast
  ([U42](ux-rules.md#feedback)), say each toast's text (and ", n times") when
  it first shows and again when its count goes up, without its buttons: an `err` toast's in a
  `role="alert"` region, read at once, every other's in a `role="status"` one. A toast drawn again,
  or coming back from "and n more", is not read again, and a toast's words leave the regions when
  it goes. The toasts and the stack are not live regions, so nothing is read twice.
- **Hold:** while a mouse or pen is over the stack, or the focus is in it, `onHold(true)`; leaving
  it, the focus going elsewhere, the stack emptying under the pointer or the focus, or the
  toaster unmounting calls `onHold(false)`. A touch over it does not hold it; a tap that focuses
  one of its buttons does, as any focus in it.
- **Keyboard:** the buttons are in the Tab order. Escape on a focused toast dismisses it, and is
  not passed on (so a sheet or dialog behind it stays open). After a toast that held the focus is
  dismissed, the focus moves to the toast beside it, or back to where it came from into the stack
  when none is left.
- The action is a `Button` and Dismiss an `IconButton`, so both keep a 36 px target on touch. A toast rises in over
  `--pb-motion-slow`, still under reduced motion; under forced colours the stripe stays, in the
  system's text colour.

**`EventLog`**: what happened, as a list of timestamped entries, newest first (a node's events, a
session's history). `entries: { id, time, severity, subject?, message }[]` (`time` a `Date`, ms
since the epoch or a string `Date` parses; `severity` `"error" | "warning" | "info"`, open: any other
is drawn with the neutral mark and its own word; `subject` the name of what it happened to;
`message` the sentence, a `ReactNode`), `severity?` and `subject?` (the filters, held by the app:
only entries of that severity, exactly, and about that subject are shown; empty or not given
shows all), `onSeverityChange?(severity)` and `onSubjectChange?(subject)` (given, the built-in
filter for each is shown), `filters?` (a slot for the app's own filter controls, before the
built-in ones), `onSubject?(subject, entry)` (given, each subject is an [`EntityLink`](#actions)
that calls it), `formatTime?(time)` (draws the time the app's way), `now?` and `locale?` (for the
default times), `live?`, `maxBlockSize?` (a CSS length, a number in px: the rows' own scroll box,
below), `labels?`, plus native `div` props.

- **Rows:** newest first by `time`; entries of one time keep the order given, and a time that is
  not a time goes last (`eventLogOrder` is the rule). Each row is its severity's mark (the icon
  set's, in its tone, as `DiagnosticList`'s: `ErrorGlyph` in `--pb-err`, `WarningGlyph` in
  `--pb-warn`, `InfoGlyph` in `--pb-quiet`, `HelpGlyph` in `--pb-muted` for any other), centred on
  the first line and hidden from screen readers, which read the severity's word before the entry
  instead; the time, muted, by default a [`RelativeTime`](#text-and-facts) with short units ("3 min.
  ago", its absolute time as its title); the subject in 600; and the sentence, which wraps under
  them in a narrow log. Rules between rows in `--pb-line` (`CanvasText` under forced colours).
- **The head:** a count, "5 events", or while filtered "2 of 5 events", and the filters at its far
  end. The built-in ones are `Select`s named by `severityFilter` and `subjectFilter`, offering every
  severity the entries have (error, warning, info, then the rest) and every subject (sorted), each
  after its "all" choice, and the current value even when no entry has it. A choice asks the
  app's callback; nothing changes until the app passes the new value. They are reached by Tab, in
  the platform's own list.
- **None:** "No events" while there are no entries, "No events match the filters" while the filters
  leave none, in place of the rows.
- **`live`:** the rows sit in a `role="log"` named by the count, there from the start even while
  empty, so a screen reader reads each new entry politely as it arrives. Off by default, as a
  busy log read aloud would drown the page.
- **Many rows:** not virtualised. Rows are memoised and the order and the filters are worked out
  once per change of the entries or the filters, and every default time ticks on the one timer
  `RelativeTime`'s share, so five hundred rows draw at once and a tick redraws only the times.
- **Scrolling:** without `maxBlockSize` the log grows with its rows and the scroll box is the
  app's; nothing is added. With it, the rows (and the `live` log round them) sit in a box of their
  own under the head, at most that block size, that scrolls on its own (`overscroll-behavior:
  contain`), so the count and the filters stay in sight, the newest row at its top. As
  `DataTable`'s box, it is a `role="region"` (named by `labels.list`) and a tab stop while its
  content overflows (`useScrollFocus`), so the browser's arrow keys and Page Up and Down scroll it,
  with an inset 2 px accent focus ring (`CanvasText` under forced colours); a log that fits adds no
  stop. The empty and no-match lines stay above it.
- **Touch:** the rows' words and the filters' are 16 px.
- **`labels`** (`EventLogLabels`, `defaultEventLogLabels`): `list` ("Events"), `count(shown,
  total)`, `empty`, `noMatch`, `severity(severity)` ("Error", "Warning", "Info", else the word as
  given), `severityFilter` ("Severity"), `allSeverities`, `subjectFilter` ("Subject"),
  `allSubjects`.

**`ConditionList`**: conditions that hold or have held (a thing's ongoing troubles and the ones
that cleared), each with how many times it began, when it last did, and its sentence.
`conditions: { id, active, count, last, message, subject?, code?, severity? }[]` (`active` holding
now, else settled; `last` a `Date`, ms since the epoch or a string `Date` parses; `severity` while
active, `"error" | "warning" | "info"`, `warning` by default, open: any other has the neutral
mark), `onSubject?(subject, condition)` (given, each subject is an [`EntityLink`](#actions) that
calls it), `formatTime?(time)`, `now?` and `locale?` (as `EventLog`'s), `labels?`, plus native
`div` props.

- **Order:** active first, then settled, each latest `last` first; one time's keep the order given
  (`conditionOrder` is the rule).
- **Rows:** an active condition's mark is its severity's icon in its tone (`EventLog`'s); a settled
  one's is `CheckCircleGlyph`, and its words are muted, so the state rests on the shape and on the
  word "Active" or "Settled" a screen reader reads before it (the marks are hidden), never on
  colour alone. Under the sentence, a muted line of its facts: its code in code type, its subject,
  its count ("once", "12 times") and "last" with the time (a short-unit
  [`RelativeTime`](#text-and-facts) by default). Rules between rows in `--pb-line` (`CanvasText`
  under forced colours, where the settled mark is the text colour too).
- **None:** "No conditions" in place of the list. **Touch:** its words are 16 px.
- **`labels`** (`ConditionListLabels`, `defaultConditionListLabels`): `list` ("Conditions"),
  `empty`, `active`, `settled`, `count(count)`, `last` ("last").

### Commands and keys

**`CommandPalette`**: a search field over the app's commands, in a portal on `<body>`. `open`,
`onClose`, `commands: { id, label, keywords?, group, keys?, hint?, run, disabled? }[]`, `at?: { x, y }`,
`platform?` (the keys' platform), `labels?` (its words, [rule 8](#rules-every-component-keeps):
`palette`, its name, "Commands"; `placeholder`, "Type a command"; `empty`, "No commands";
`noMatch(query)`, "No command matches “query”"; `matchedKeyword(keyword)`, the line of a row found
through a keyword, given the keyword with its matched letters marked, "also: keyword"; `keyNames`,
`keyLabel`'s `names` for the keys, none by default) and `className?`.

- **Commands.** Each is listed under its `group`, the groups in the order they first appear. `keys`
  (a key string or several, as [`useShortcuts`](#useshortcuts) takes them) is drawn through
  `keyLabel` and given as `aria-keyshortcuts`; the palette binds nothing. `hint` is a quieter
  second line (what the command does, or what it acts on), shown but not matched. A `disabled`
  command is listed, dimmed and `aria-disabled`; the keys skip it and a press on it does nothing.
  An option's name is its words as shown: the label, a matched keyword's line, the hint and the
  keys.
- **Long rows.** A label or hint too long for its row ends in an ellipsis at rest, and the active
  row writes both out whole, wrapping, so the keyboard reads a cut row by moving to it
  ([F20](foundations.md#type)); on touch every row is written out, as a tap runs a row without
  making it active first.
- **Matching.** The query matches a label when its letters appear in it in order, in any case,
  white space ignored ("adn" matches "Add a node"). The best way the letters can be found is kept:
  the label's start and the start of a word (after a space or a mark, or a capital after a small
  letter) score more, letters together score more, gaps and a late start less. Each group's
  matches go best first and the groups by their best, ties in the order given; the matched letters
  are drawn in `<mark>`, in the accent at weight 600 (underlined under forced colours), so a match never
  rests on colour alone. An empty query lists every command as given. `rankCommands(commands,
  query)`, `matchSubsequence(text, query)` and `markRuns(label, indices)` are the same steps,
  exported and pure.
- **Keywords.** `keywords` are other words a command may be found by (another name, a synonym).
  The label is matched first; only a command whose label does not match is tried against its
  keywords, the same way, and the best-scoring keyword is kept (the first given of equal scores).
  The ranking rule, within a group and between groups alike: higher score first; of equal scores a
  label match before a keyword match; then the order given (for groups, where each first appears).
  So a keyword match goes below every label match that scores the same or more, and above one that
  scores less. A row found through a keyword keeps its label unmarked and shows a quieter line under
  it, `labels.matchedKeyword` around the keyword with its matched letters marked as a label's are;
  that line is part of the option's name, so a screen reader hears the same words. Keywords are
  never shown otherwise, and an empty query does not consult them. `rankCommands` gives such a
  row's `keyword: { text, indices }`.
- **Keyboard.** The focus stays in the field, a `combobox` controlling the `listbox`; the active
  command is its `aria-activedescendant`, the first enabled match after every keystroke and kept
  by `id` while the commands change. The arrows move one (wrapping at the ends), Page Up and Page
  Down a listful, Home and End to the first and last (Shift+Home and Shift+End stay with the
  field, to select its text), and Enter runs the active one. Running a command asks to close
  (`onClose`) and then calls `run`.
- **Closing.** Escape (not passed on to the page), Tab (as a combobox's list closes), a press
  outside the box, and the focus leaving it for another element call `onClose`. Opening focuses
  the field; closing gives the focus back to what had it, unless it already went elsewhere.
- **Placement.** Without `at` it is centred near the top over the scrim, 560 px wide at most (the
  width less the gutters on a phone). With `at` (a point in the window, where a press happened) its
  top-left corner sits there over a clear layer, 320 by 360 px at most, moved back inside the
  window less an 8 px gutter where it would cross an edge, and smaller in a smaller window; it
  follows the window as it resizes. `placePalette(at, window)` is that rule, and `PALETTE_WIDTH`,
  `PALETTE_HEIGHT` and `PALETTE_GUTTER` its sizes.
- **Empty and no match.** A `role="status"` line, there from the start so a screen reader hears
  the change, says `labels.empty` with no commands and `labels.noMatch(query)` when none match.
- On touch the field has 16 px text and the rows are at least 40 px tall. It fades in over
  `--pb-motion-fast`, still under reduced motion; under forced colours the active command keeps a
  frame in the system's highlight.

**`ShortcutSheet`**: the keys an app binds, listed in a [`Dialog`](#overlays). `open`, `onClose`,
`shortcuts: { keys, label, group }[]`, `children?` (a note under the lists), `platform?`,
`labels?` (its words, [rule 8](#rules-every-component-keeps): `title`, the dialog's title,
"Keyboard shortcuts"; `or`, "or"; `empty`, "No shortcuts"; `close`, "Close"; `keyNames`, as the
palette's) and `className?`.

- One section per group, in the order the groups first appear, named by its heading (an `h3`);
  each a `<dl>` of what a key does beside the key in a key cap, drawn through `keyLabel` and
  given as `aria-keyshortcuts`. Several keys that do the same are joined by `labels.or`.
  `groupShortcuts(shortcuts)` is the grouping, exported.
- It binds nothing: the app's `useShortcuts` table is usually where the lines come from. The rest
  (focus, Escape, the scrim, phone width) is `Dialog`'s.

### Code

**`DiffView`**: unified diff text, drawn line by line in code type on the code surface. Either
`diff` (one diff, drawn whole without a heading) or `files: { path, diff }[]` (one section per
file, in order), plus `level?` (the files' headings, h2 to h6, h3 by default), `collapsed?` (the
paths folded away), `onToggle?(path, open)`, and native `div` props.

- **Lines:** each keeps its `+` or `-`, so a change never rests on colour alone. Added lines are in
  `--pb-added` and removed ones in `--pb-removed`, each with a bar of its tone at the start; hunk
  headers (`@@`) are in `--pb-code-directive`; git's header lines (`diff --git`, `index`, `---`,
  `+++`) and `\ No newline at end of file` in `--pb-code-comment`. CRLF reads as LF.
- **Files:** each is a heading holding a button that shows the file's name (the path's last part),
  then its folder in `--pb-muted` on one line, cut from its start with an ellipsis when space runs
  out ("…/config/lights"), so the whole path is in words (U47); the whole path is also its title. The
  folder gives up its room before the name wraps. The button is named by the name, then the folder
  ("settings.conf config/lights"); a file with no folder shows its name alone. The button folds the file (`aria-expanded`, `aria-controls`).
  With `collapsed` the app holds the fold and a press only calls `onToggle`; without it the view
  keeps its own, every file open at first, and still calls `onToggle`.
- A wide diff scrolls sideways; each diff body is a tab stop, so it scrolls from the keyboard too.
  On touch the heading buttons are at least 36 px tall with 16 px words. The chevron turns on
  `--pb-motion-fast`, so it is still under reduced motion.

**`CodeEditor`**: a text editor for configuration text, with highlighting, line numbers and the
app's diagnostics. `value`, `onChange?(value)`, `language?: "knobly"`, `highlight?`,
`diagnostics?: { line, column?, severity, message, code? }[]`, `readOnly?`, `onCaret?({ line,
column, offset })`, `lineNumbers?` (true by default), `indent?` (what Tab inserts, a tab by
default), `labels?` (its words, [rule 8](#rules-every-component-keeps): `diagnostic(d)`, how a
diagnostic is read and shown on its mark, "Line 3, column 5: error E1: message"; `tabKey`, "Tab
indents. Press Escape, then Tab, to move on."; `defaultCodeEditorLabels`), plus native `textarea`
props.

- **How it is drawn.** A native textarea holds the text, the caret, the selection and every edit,
  its glyphs transparent; a highlighted copy of what it shows is drawn behind it, sharing every
  metric (code face, `--pb-code-size`, line height, padding, a 4-column tab, no wrapping), and
  follows its scroll. No editor library is used. CRLF and a lone CR are shown as LF (a textarea
  holds LF only), so an edit gives the text back with LF; the last line keeps its height, and the
  copy has room past the end, so it scrolls as far as the textarea. Under forced colours the copy
  goes and the plain textarea is drawn in the system's colours.
- **The textarea is the component** for everything but layout: `id`, `aria-*`, `ref`, `rows`,
  `name`, `placeholder` and every other native prop go to it, so a [`Field`](#forms) names and
  describes it; `className` and `style` go to the frame around the gutter and the box. It sizes
  by `rows`, or fills a frame the app sizes, and can be resized vertically. `readOnly` draws it on
  `--pb-code-surface-readonly`.
- **Highlighting.** `highlight` wins over `language`. `highlight(text)` is the app's highlighter:
  from the shown text (LF line breaks) to spans `{ start, end, class }` (offsets into it, `end`
  exclusive), pure and total. Spans are clipped to the text and empty ones ignored; where two
  overlap the later one wins; text no span covers is plain. The classes `directive`, `keyword`,
  `word`, `variable`, `number`, `string`, `comment`, `punctuation` and `error` are drawn in the
  code tokens (`--pb-code-*`, [`tokens.md`](tokens.md#the-tokens)); `space` and any other class
  are drawn as plain text. `language: "knobly"` highlights [knobly](https://github.com/mcurcio/knobly)
  text with knobly's own highlighter (`knobly/highlight`), imported from the optional `knobly`
  peer the first time a view asks for it, once for the page (`loadKnobly()` starts it early); the
  text is plain until it has loaded, and stays plain, with one warning on the console, when
  `knobly` is not installed. Any other language is drawn as plain text.
- **Diagnostics.** A diagnostic's `line` and `column` count from 1, the column in UTF-16 code
  units (a tab is one); a line past the end is read as the last. Each line a diagnostic names gets
  a mark in the gutter by its worst severity, its icon of the set in its tone
  ([F8](foundations.md#tones)): `ErrorGlyph` in `--pb-err` for `error`, `WarningGlyph` in
  `--pb-warn` for `warning`, `InfoGlyph` in `--pb-quiet` for `info`, and `HelpGlyph` in
  `--pb-muted` for any other severity, so the severity never rests on colour alone; under forced
  colours each icon is the system's text colour; the mark's tooltip lists the line's diagnostics, a convenience: the
  same words are read in the textarea's description (below) and listed under the box by
  `DiagnosticList` (below), each row putting the caret at its place
  ([patterns](patterns.md#editing-text), [U47](ux-rules.md#feedback)). Under the text a
  wavy line in the same tone runs from the column to the end of the word there (one character on
  white space), or under the line's text when there is no column; where marks overlap, error
  wins over warning over info over any other. A press on a gutter mark focuses the textarea and puts the
  caret at the line's first diagnostic. The gutter and the copy are hidden from screen readers:
  every diagnostic is read, in the order given, as part of the textarea's description, after the
  app's own `aria-describedby` (a `Field`'s hint and error), through `labels.diagnostic`. The
  description is not live, so it is not announced on every keystroke.
- **Keyboard.** Tab inserts `indent` in place of a selection within one line; across lines it
  indents each line the selection touches (empty lines are left alone). Shift+Tab outdents each
  line the caret or selection touches by `indent`, a tab, or up to the indent's width in spaces
  (4 for a tab). **Escape, then Tab** (or Shift+Tab) moves the focus on as usual, so the keyboard
  can always leave; Escape counts for the next key only, and is not stopped, so a dialog around
  the editor still closes on it. While it can be edited, `labels.tabKey` is read in its
  description. Read-only, Tab always moves on. Tab's edits go through the browser's own editing
  (`execCommand("insertText")`, the one way to keep the undo history, so Ctrl+Z takes an indent
  back), and by value where the browser has none. `tabEdit(text, start, end, indent, out)` is the
  rule, exported and pure.
- **The caret.** `onCaret` is called when the caret moves (a key, a press, an edit, a gutter mark,
  or code that moves the selection, as a `DiagnosticList` row: the textarea's own `selectionchange`
  and `select` events count while it has the focus), once per place, with its line and column (from 1) and offset; the caret is the selection's
  moving end. `caretAt(text, offset)` and `offsetAt(text, line, column)` are the conversions, and
  `shownText`, `codeRuns`, `gutterRows` and `markLevel` the other steps, exported and pure.
- **The gutter** numbers every line in `--pb-muted` on `--pb-sunken`, as wide as the widest
  number. On touch the text (and the gutter's) is 16 px, as `--pb-code-size` is there, and each
  mark's hit area is 36 px square, centred on it (where marks sit on neighbouring lines they share
  the overlap, and the gutter's edge clips it), while the mark drawn stays the glyph box. A mark is
  the glyph box (`--pb-glyph`) wide and one row high, so it never grows the row it sits on. The marks are a
  pointer shortcut; the keyboard reaches each diagnostic by its line and column. It does not
  animate, so there is nothing to stop under reduced motion.

**`DiagnosticList`**: an editor's diagnostics listed in words, for under the box (where it sits is the
app's layout). `diagnostics` (the `CodeDiagnostic`s the app gives `CodeEditor`, listed in the order
given), `editor?` (a ref to the editor's textarea: the `ref` given to `CodeEditor`), `onGo?(diagnostic)`
(after a row's press, as when the app must first show the editor), `labels?` (its words, [rule
8](#rules-every-component-keeps): `diagnostic(d)`, a row's words, CodeEditor's own by default, "Line 3,
column 5: error E1: message", so a row reads as the mark's tooltip and the editor's description do;
`count(n)`, "No problems", "1 problem", "n problems"; `defaultDiagnosticListLabels`), plus native
`div` props.

- **Rows.** Each diagnostic is a `<button>` in a list named by the count, its words written out whole
  and wrapping, after a mark of its severity, the gutter's icon in its tone (`ErrorGlyph`,
  `WarningGlyph`, `InfoGlyph`, `HelpGlyph` for any other), centred on the words' first line,
  hidden from screen readers as the words say the severity. A press (or Enter or Space) focuses the
  editor's textarea and puts the caret at the diagnostic's line and column (`offsetAt`; the line's
  start without a column), as a press on its gutter mark does, and then calls `onGo`.
- **The count** is a `role="status"` line, there from the start, so a new check's count is read
  politely ([U34](ux-rules.md#states), [U42](ux-rules.md#feedback)); with no diagnostics it says `labels.count(0)` and there
  is no list.
- **Look:** `--pb-text-sm` words, a row's face `--pb-sunken` on hover, the 2 px focus ring; on touch
  each row is at least 36 px tall with 16 px words. Its stylesheet's logical paddings and `text-align:
  start` put the mark at the inline start in right-to-left text. Hover changes over
  `--pb-motion-fast`. Under forced colours the marks keep their shapes in `CanvasText`.

**`CodeText`**: read-only highlighted text, in code type on the read-only code surface. `value`,
`language?: "knobly"`, `highlight?` (highlighted as `CodeEditor` is, `highlight` winning), plus
native `pre` props (`ref` included; name it with `aria-label` where no heading does). CRLF reads as
LF; lines are kept as written, and a wide one scrolls sideways; the box is a tab stop, so it
scrolls from the keyboard too. It has no words of its own, so no `labels`.

### Tables

**`DataTable`**: rows and columns as a native `<table>` (a family of settings, a list of things and
their facts), in a box that scrolls on its own both ways. `caption` (names the table and its box),
`captionHidden?` (the caption kept for screen readers only, when a heading beside it says it),
`columns: { key, header, cell?, align? }[]` (in order; `cell(row, index)` draws a column's cell,
and without one the row's field at `key` is shown when it is a string or a number; `align?: "start"
| "end" | "center"`, open, others at the start: numbers at the end), `rows` (in the order shown),
`rowKey(row, index)` (unique, kept across renders), `rowHeader?` (the column whose cells head their
rows, `<th scope="row">`; the first by default, `null` for none), `muted?(row, index)` (a row that
is there but not in use, drawn in `--pb-muted`), `size?` (`sm` for dense rows), `labels?` (its
words, [rule 8](#rules-every-component-keeps): `empty`, "Nothing to show";
`defaultDataTableLabels`), plus native `div` props on the box (`ref` included; size it with
`style` or a class, as `maxBlockSize`).

- **Headers:** the columns' headers are `<th scope="col">`, in `--pb-muted` at the small size and
  600 weight, over the strong line; row headers are at 600 weight.
- **Sticky:** the header row sticks to the box's top and the first column to its inline start (the
  right in right-to-left text, by `inset-inline-start`), each on the surface so what scrolls under
  it is hidden, the corner over both. The cells keep their own edges (`border-collapse: separate`),
  so a stuck cell keeps its line.
- **Keyboard:** the box is a `role="region"` named by the caption, and a tab stop while its content
  overflows (`useScrollFocus`, as `Panel`'s body), so the browser's arrow keys and Page Up and Down
  scroll it, with an inset 2 px accent focus ring; a table that fits adds no stop. Controls in
  cells are in the Tab order as anywhere. It is a static table, not a WAI-ARIA grid: there is no
  cell-by-cell arrow navigation.
- **Muted** is emphasis, not state: a row's state the person must know is said in its cells' words
  (a `Badge`, a word), since a muted colour alone says nothing to a screen reader.
- **No rows** draws one cell across every column with `labels.empty`, muted.
- It does not sort, filter or page: the app passes the rows in the order and number to show.
- Under forced colours the edges are the system's text colour, so the stuck parts stay parted.

### Queued changes

**`ChangeList`**: the changes an app holds until a save, listed in words
([patterns](patterns.md#saving-or-queuing-changes)). `changes: { id, change, label, detail?, refused?
}[]` (in the order the app holds them, the newest last; `change` is `"added" | "removed" | "renamed" |
"changed"`, open; `label` and `detail` any node, the app's words for what changes; `refused` a check's
reason, a string), `onDrop?(id)` (each row's drop button; without it there is none), `actions?` (a slot
at the head's far end: the app's Check, Save and Discard), `labels?` (its words, [rule
8](#rules-every-component-keeps): `added`, `removed`, `renamed`, `changed`, the Badge's words; `count(n)`,
"No changes", "1 change", "n changes"; `drop`, "Drop"; `refused(reason)`, "Refused: " and the reason;
`defaultChangeListLabels`), plus native `section` props.

- **Rows.** Each change is a list item: a [`Badge`](#state) in its change's tone with its word (a change
  it does not know is drawn neutrally, by its own word), then its `label`, its `detail` in `--pb-muted`
  and `--pb-text-sm`, and, for a refused change, `labels.refused(reason)` in `--pb-err` with an
  `--pb-err` stripe at the row's inline start, so the change at fault is marked in words as on the
  canvas ([U58](ux-rules.md#live-pending-queued-refused)). The drop button, a small neutral `Button` at
  the inline end, is described by the row's words, so several read apart; it asks `onDrop` with the id,
  and the app takes the change out of its queue.
- **The count** is a `role="status"` line, there from the start (the section's name, unless the app
  names it), so a change of count is read politely ([U34](ux-rules.md#states),
  [U42](ux-rules.md#feedback)); with no changes it says `labels.count(0)` and there is no list.
- **The queue is the app's,** and holds only the net change ([U50](ux-rules.md#confirmation-and-undo)):
  the list draws the changes it is given. Queuing the reverse of a queued change drops that change
  rather than adding a second: removing a node added in the queue drops the add (and any change to
  it); adding back a node removed in the queue drops the removal; renaming back to the name the
  source holds drops the rename; setting a value back to the source's drops the change. A change to
  something added in the queue folds into the add, which stays `added` with the new settings. Mod+Z
  drops the last change ([U18](ux-rules.md#focus-and-keyboard)), and Discard drops them all. Save is
  unavailable while a check refuses ([U6](ux-rules.md#focus-and-keyboard)).
- **Look:** rows edged by `--pb-line` between them; on touch each drop button is at least 36 px tall,
  as a `Button` is. Its paddings and the stripe are logical, so in right-to-left text the Badge is at
  the right and Drop at the left. It does not animate. Under forced colours a refused row's stripe is
  in `CanvasText`.

### Time

Two parts for a timebase an app runs (a clock, a sequence, a recording) and what comes out of it.
They need no React Flow, so they sit here rather than in `/graph`: an app with no graph can use them,
and a graph app puts them in a node's slots (`status`, `controls`, `callout`) or its inspector.

**`Transport`**: steers a running timebase: play, pause and stop, joined in a
[`ButtonGroup`](#actions) of [`IconButton`](#actions)s (`PlayGlyph`, `PauseGlyph`, `StopGlyph`), then
its rate in a [`NumberStepper`](#numberstepper), then a short note and the app's actions. The state
and the rate are the app's ([rule 5](#rules-every-component-keeps)): a press or a step asks, through
its callback, and nothing changes until the app passes the new value.

```tsx
<Transport state={clock.state} rate={clock.rate} label="Clock"
  onPlay={clock.run} onPause={clock.pause} onStop={clock.stop} onRateChange={clock.setRate} />
```

#### Transport props

| Prop | What it is |
|---|---|
| `state` | `"running" \| "paused" \| "stopped"`, open: the button of that state is drawn pressed (`aria-pressed`); one it does not know presses none. Set as `data-state` on the root |
| `rate?` | The rate, 1 (the normal speed) by default |
| `onPlay?`, `onPause?`, `onStop?` | Ask to run, pause, stop. A button drawn without its callback is disabled, so it never looks as if it acts. A press on the button already pressed asks nothing, as a segmented `ButtonGroup`'s |
| `onRateChange?(rate)` | Asks for a new rate: each step and each typed value sent (Enter or the focus leaving), rounded and held to the range, and, when Escape cancels a step, the rate it began at if the app has moved off it (a step or a draft the app never took asks nothing). Without it the rate is read-only (focusable and read, its steppers disabled) |
| `controls?` | `("play" \| "pause" \| "stop" \| "rate")[]`, the controls drawn, always in that order; every one by default (`transportControls`). One left out is not drawn at all; with no button left there is no button group |
| `rateMin?`, `rateMax?`, `rateStep?`, `rateDecimals?` | The rate's range and step: 0, none, 0.1 by default ([`NumberStepper`](#numberstepper)'s `min`, `max`, `step`, `decimals`). The places are by default the step's or the rate's, whichever has more, at most three, so a rate finer than its step (1.25 by steps of 0.1) is shown as it is |
| `note?` | A short note after the controls (how the rate was set: "Set by hand · saved value 2"), in `--pb-muted` |
| `actions?` | A slot at the end: the app's buttons that act on the note (a `Button` "Keep") |
| `size?` | `md` (the default) or `sm`, the compact one: the buttons at `--pb-row` and the rate field and its steppers with them, for a node's header or a dense toolbar |
| `label?` | The group's accessible name, what it steers ("Clock"), winning over `labels.name` |
| `labels?` | Its words ([rule 8](#rules-every-component-keeps)), English in `defaultTransportLabels` (`TransportLabels`): `name` ("Transport"), `buttons` (the joined buttons' name, read inside the group's: "Playback"), `play`, `pause`, `stop` (the buttons' names and tooltips), `rate` (the field's name, "Rate"), `rateUnit` ("×", after the value and read with it), `slower` and `faster` (the steppers' names) |

Other native `div` props pass through to the root, `ref` included, but a div's media-event handlers
`onPlay`, `onPause` and `onRateChange`, whose names the transport's callbacks take.

- **Keyboard:** the root is a `role="group"` named by `label`. The buttons are one tab stop (the
  `ButtonGroup`'s toolbar, named `labels.buttons`, so the group's name is not read twice), the pressed one holding it; the arrows, Home and End move
  between them, and Space or Enter presses. The rate field is the next tab stop, with the
  spinbutton's keys ([`NumberStepper`](#numberstepper)); its steppers are pressed, not tabbed to.
- **The note** is a `role="status"` region, there from the start and taking no room while empty, so
  a note that comes or changes is read when the screen reader is free ([U42](ux-rules.md#feedback)).
- **Turning controls off:** an app that does not let the person pause or stop passes no `onPause` or
  `onStop` (the buttons are drawn, disabled), or leaves them out of `controls` (not drawn). The
  rate's field is sized for a rate (six characters), so a full transport fits a toolbar; in a node's
  header the app leaves the rate out (three joined `sm` buttons are 64 px).
- **Look and touch:** the buttons have `ButtonGroup`'s joined face; a pressed one is in the accent on
  the sunken face, disabled or not, so a transport with no callbacks still shows its state; a disabled one that is
  not pressed is muted. The row wraps in a narrow pane. On touch every button and
  the rate field are 36 px whatever the size. It does not animate beyond its controls' hover colour.

**`FrameStrip`**: one output's values over a span of time, as a strip of equal cells along a time
axis, one cell a frame, the first at the inline start; under it the axis's two times, then an optional
caption. A frame is a colour, a number or no value.

```tsx
<FrameStrip label="Output 1" frames={frames} start={0} end={4.8} caption="The last 48 frames" />
```

#### FrameStrip props

| Prop | What it is |
|---|---|
| `frames` | `(string \| number \| null)[]`, oldest first, evenly spaced from `start` to `end`. A string is a CSS colour, the app's data (not a token), drawn as itself; a number is drawn in `--pb-accent` mixed over the track by its level between `min` and `max`; `null`, a number that is not finite, or a blank string is no value, the track alone |
| `start`, `end` | The times the first frame begins and the last ends at, in the app's unit |
| `min?`, `max?` | The levels a number frame is empty and full at: 0 and 1 by default; a number outside is clamped (`frameStripLevel(value, min, max)` is the rule) |
| `caption?` | Shown under the axis (a `figcaption`): what the strip shows |
| `reason?` | Why there are no frames to show; given, the strip is unavailable and shows it in place of its frames |
| `label?` | The figure's accessible name, what it shows ("Output 1"), winning over `labels.name` |
| `labels?` | Its words ([rule 8](#rules-every-component-keeps)), English in `defaultFrameStripLabels` (`FrameStripLabels`): `name` ("Frames"); `time(time)`, a time on the axis and in a tooltip (the number, at most three decimals; an app with a unit writes its own, adding " s"); `value(value)`, a number frame's value (at most two decimals); `noValue` ("no value"); `frame(time, value)`, a cell's tooltip ("0.5: 0.42"); `summary(count, start, end)`, what the cells are read as ("48 frames from 0 to 4.8"); `empty` ("No frames") |

Other native `figure` props pass through to the root, `ref` included.

- **What is read:** the root is a `<figure>` named by `label`; the cells are one `role="img"` read as
  `labels.summary`, and the axis is hidden from screen readers, as the summary says its ends. Each
  frame's time and value are its cell's tooltip, a convenience: a value the person needs read is the
  app's to write elsewhere ([U47](ux-rules.md#feedback)). The root's `data-status` is `frames`,
  `empty` or `unavailable`.
- **Empty and unavailable:** with no frames the strip says `labels.empty`, and with a `reason` it says
  the reason, in `--pb-muted` on a dashed `--pb-line-strong` track, in words a screen reader reads
  ([U47](ux-rules.md#feedback)); the axis still says the span.
- **Size and direction:** it fills its container's width; the track is 14 px high and its cells share
  it equally, with no gap, so adjacent frames of one value read as one run. The axis's times are in
  tabular digits. In right-to-left text the first frame is at the right.
- It takes no focus and does nothing. Its frames come as props, so it re-renders for a new set: an
  app that adds frames many times a second passes a window of them at the rate it draws, not each
  frame ([rule 6](#rules-every-component-keeps)).
- **Forced colours:** a colour frame keeps its own colour (`forced-color-adjust: none`, the colour is
  the data); a number frame is `CanvasText` at its level's opacity (`Highlight` is the selection's,
  [U74](ux-rules.md#forced-colours)); the track is edged in `CanvasText`. Nothing animates.

## Shell (`/shell`)

```ts
import { AppShell, clampDrawerHeight, clampInspectorWidth, drawerBounds, inspectorBounds } from "@mcurcio/patchbay/shell";
```

The shell is drawn with primitives and hooks: importing `/shell` loads `/primitives` and its
stylesheet, and `/hooks`.

### `AppShell`

The usual layout of a graph editor: a top bar, the canvas, an inspector at the inline end (the
right in left-to-right text) and a drawer along the bottom, filling the screen.

```tsx
<AppShell
  topBar={{ brand, status, start, end }}
  inspector={{ title, actions, content, open, onOpen, width, onWidth }}
  drawer={{ header, content, open, onOpen, height, onHeight }}
  labels={labels}
>
  {canvas}
</AppShell>
```

- **`topBar?`**: slots drawn in reading order (left to right in left-to-right text): `brand` (the
  app's mark or name), `status` (a short state, a connection's `Pill`), `start` (the app's
  controls, taking the free width and giving it up first) and `end` (at the far end: a theme
  switch, a menu). The bar is `--pb-bar` high (44 px) and a `<header>`. Without `topBar` there is no bar.
- **`children`**: the canvas, filling the workspace, a `<main>`; the app's `<ReactFlow>` goes
  here.
- **`inspector?`**: `title?`, `actions?`, `content`, `open`, `onOpen(open)`, `width` (px) and
  `onWidth(px)`. With a `title` (the selection's name) or `actions`, the shell draws the inspector's
  one header row itself and `content` is the body under it: on a wide window a [`Panel`](#layout)'s
  header (the title as its h2, the actions at its far end); in the narrow window's sheet the
  sheet's own header row, the title, the actions and the close button side by side, never a close
  row above another header. Without either, `content` is drawn as given (usually a `Panel`, which
  scrolls on its own). On a wide window, while open, it is a region
  named "Inspector" beside the canvas, `width` px wide, with a vertical [`Splitter`](#layout) on its
  inline start edge that calls `onWidth`; while closed it is not drawn. The app shows and hides it
  with its own control (in the top bar, or on a selection); the shell draws no button of its own
  for it on a wide window.
- **`drawer?`**: `header` (beside its show and hide button), `content`, `open`, `onOpen(open)`,
  `height` (px, the open drawer's whole height, header included) and `onHeight(px)`. Its header is
  always shown; its button ("Show the drawer" or "Hide the drawer", with `aria-expanded`) calls
  `onOpen(!open)`. While open, a horizontal `Splitter` on its top edge calls `onHeight`. While
  closed its body stays mounted, hidden, so what it holds (a draft, a caret, a scroll position) is
  there when it opens. It spans the window's width, under the canvas and the inspector.
- **`labels?`** (its words, [rule 8](#rules-every-component-keeps)): `inspector` ("Inspector"),
  `drawer` ("Drawer"), `resizeInspector` ("Resize the inspector"), `resizeDrawer` ("Resize the
  drawer"), `showDrawer` ("Show the drawer"), `hideDrawer` ("Hide the drawer") and `close`
  ("Close", the inspector sheet's close button). `className?` is added to its own.

**Sizes.** The inspector is held to 280–560 px (`inspectorBounds`), the drawer to 120 px and 70 %
of the window's height (`drawerBounds`, followed as the window resizes). A size out of bounds, or
not a finite number (one kept from a larger window), is drawn within them, in whole px, and not
written back: `onWidth` and `onHeight` are called only when the person moves a splitter.
`clampInspectorWidth(px)`, `drawerMaxHeight(windowHeight)` and `clampDrawerHeight(px,
windowHeight)` are the same rules, for an app's own checks.

**Narrow windows.** It reads [`useMediaBreakpoint`](#usemediabreakpoint): below 760 px the inspector
is a [`Sheet`](#overlays) over the canvas's inline end (the left in right-to-left text, where the
wide inspector is too), `width` px wide (and 48 px short of the canvas); below 600 px it rises from
the bottom, at most 62 % of the workspace. The sheet is named by the inspector's `title`, or by
`labels.inspector` without one, and has no splitter; its close button and Escape inside it call
`onOpen(false)`. Moving between widths keeps the inspector's `content` mounted: it is drawn once, into
an element of its own that moves between the region and the sheet, so what it holds (a draft, a
caret) survives the window crossing a width, and a focus inside it stays there. It is mounted while
the inspector is open, as before; closing the inspector still unmounts it. Its events reach React
through the shell rather than through the sheet around it, so the shell takes the sheet's Escape
inside it itself, by the same rule (a press already handled, or inside a composition, is left
alone). The root has `data-layout` (`wide`,
`narrow` or `phone`) for the app's own stylesheet.

**Escape.** The shell's only Escape is the inspector sheet's, and it acts while the focus is in the
sheet; a dialog, the palette or the shortcut sheet the app opens over it closes first, in the order
[U19](ux-rules.md#escape) gives. On a wide window Escape in the inspector is the app's.

**The whole screen.** The shell is `100dvh` high (`100vh` where `dvh` is unknown), so a phone's
browser bars never hide its foot. Each edge pads itself by its safe-area inset (the bar the top,
the drawer the bottom, both and the workspace the sides), so the bar's and the drawer's faces reach
the screen's edges while their contents clear a notch or a home indicator; the left and right
insets pad the left and right sides in right-to-left text too. The insets are non-zero only when
the app's page asks for them: `<meta name="viewport" content="width=device-width,
initial-scale=1, viewport-fit=cover">`.

**It keeps no data.** Sizes and open states are the app's props; an app keeps them across visits
with [`usePersistentState`](#usepersistentstate), checking a kept width with
`clampInspectorWidth` (Storybook's `Kept` story).

- **Keyboard:** the splitters as `Splitter`'s keys (arrows, Home, End; in right-to-left text the
  inspector is on the left and its splitter mirrors); the drawer's button and the sheet's close
  button are buttons.
- **Touch:** the splitters' hit areas are 36 px and the drawer's button 36 px, as the primitives'.
- **Motion:** the shell animates nothing of its own; the sheet's entrance stops under reduced
  motion. Forced-colours mode draws its edges in the system's colours.

## Hooks (`/hooks`)

### `usePersistentState`

`usePersistentState(key, initial, check, { storage? })` returns `[value, setValue]`: React state
kept in `localStorage` under `key`. The key is the app's whole key, its own prefix included, so two
apps on one origin never share a value (a version in the prefix moves when a value's shape
changes).

- It starts from the kept value when `check(value: unknown)` returns one, else `initial`; `check`
  returns the value (or one made from it) or `undefined`. Text that is not JSON, or fails the check,
  is ignored.
- Every read and write is in `try`, so a private window, blocked storage or a full quota leaves a
  value that lasts the page's life, not a failure.
- `initial` is never written; only values the app sets are. A new `key` reads that key afresh.
- `storage` replaces `localStorage` (a `StorageLike`; `null` keeps nothing). `readKept`,
  `writeKept` and `browserStorage` are the same steps outside React.

### `useTheme`

`useTheme({ key?, storage?, root? })` returns `[choice, setChoice]`, `choice` being `"system"`,
`"light"` or `"dark"`. It keeps the choice through `usePersistentState` under `key`
(`"patchbay/theme"` by default; an app names its own) and writes it to `data-theme` on `<html>` (or
`root`) before paint; system removes the attribute, so the page follows the system
([`tokens.md`](tokens.md#the-theme)).

`themeScript(key)` returns the body of an inline `<script>` for the app's `index.html`: it applies
the kept choice before the first paint, so a dark page never flashes light. The helpers
`nextTheme`, `checkTheme`, `applyTheme`, `themeChoices`, `defaultTheme` and `defaultThemeKey` are
exported too.

### `useShortcuts`

`useShortcuts(bindings, { enabled?, platform? })` binds a table of keys on the window while the
component is mounted. Each binding is `{ keys, run, inTextFields?, enabled?, repeat?,
preventDefault? }`; the table may change every render, and the one listener always reads the latest.
`enabled: false` turns the whole table off (while a dialog the keys must not reach is open, say).

- **Key strings.** Modifiers then the key, joined by `+`: `"Mod+K"`, `"Mod+Shift+Z"`, `"Shift+?"`,
  `"Delete"`, `"Escape"`. `Mod` is Cmd on Apple platforms (macOS, iOS, iPadOS) and Ctrl elsewhere;
  `Ctrl`, `Alt`, `Shift` and `Meta` are those keys on every platform. The key is a `KeyboardEvent`
  key name or the character it types, in any case; `Space`, `Esc` and `Plus` (or `"Mod++"`) are read
  too. `keys` may be a list of strings that do the same (`["Delete", "Backspace"]`). The table is
  also what a [`ShortcutSheet` or `CommandPalette`](#commands-and-keys) shows, through `keyLabel`.
- **Matching.** A press matches when its key is the string's and its Ctrl, Meta, Alt and Shift are
  exactly the ones named, except that a character Shift itself makes (`?`, `!`) need not name
  Shift; a digit always does (`Shift+1` is not `1`). A letter or digit that Alt or the keyboard layout turned into another character is found
  by its physical key (`event.code`), so `Alt+K` works on a Mac and `Mod+K` on a Cyrillic layout;
  a Latin letter that differs is another key. A string naming a modifier it does not know never
  matches.
- **The first binding that matches runs**, and only it; the browser's own action for the key is
  prevented unless the binding says `preventDefault: false`. A held key's auto-repeat acts only
  with `repeat: true`. A press a component already handled (`defaultPrevented`, as `Dialog`'s and
  `Sheet`'s Escape are) and a press inside an input method's composition are left alone.
- **Text fields.** While focus is in a text field, single keys and Escape never act: the field
  keeps them. A chord (a key with Mod, Ctrl, Alt or Meta) acts there only when its binding says
  `inTextFields: true`, as a command palette's `Mod+K` does. `isTextTarget(target)` is the test: a
  text-like `<input>` (not a checkbox, radio, range, button, colour or file input), a `<textarea>`,
  a `<select>`, editable content, or anything inside an element with React Flow's `nokey` class,
  which React Flow's own keys skip too. So the canvas's Delete and the app's never both act on one
  press, and a control that keeps its own keys inside the canvas is marked `nokey` once for both.

`keyLabel(keys, { platform?, names? })` writes a key string as people read it: `⌘K`, `⇧⌘Z`, `⌫`
and `⌦` on Apple platforms (modifiers as symbols in the order ⌃⌥⇧⌘), `Ctrl+K`, `Ctrl+Shift+Z`,
`Backspace` and `Delete` elsewhere; `Esc`, `Space`, arrows and `Page Up` on both. `names` replaces
the words, keyed by key name (`Escape`, `Space`, `ArrowUp`) or modifier (`Ctrl`, `Alt`, `Shift`,
`Meta`). A key with no word of its own (`F5`) is shown by its name, and a string it cannot read as
written. `ariaKeyShortcuts(keys, platform?)` writes the same as an `aria-keyshortcuts` value
(`Meta+K`, `Control+K`). `matchesKeys(event, keys, platform?)`, `findShortcut(event, bindings,
platform?)` and `detectPlatform()` are the same steps outside React.

### `useMediaBreakpoint`

`useMediaBreakpoint()` returns `{ width, touch }`: `width` is `"wide"`, `"narrow"` below 760 px or
`"phone"` below 600 px (the shell's three widths), and `touch` is true where the main pointer is
coarse and cannot hover (`(hover: none) and (pointer: coarse)`, the query behind the components'
touch sizes). It reads the media queries through `useSyncExternalStore`, so it follows the window
as it resizes or a pointer changes, and returns the same object while the answer is unchanged.
With no window to ask (on a server, before hydration, or with no `matchMedia`) it answers wide and
not touch.

`narrowBelow` (760), `phoneBelow` (600), `mediaQueries` (the three queries, for an app's own
stylesheet or `matchMedia`), `widthOf(px)` and `readBreakpoint()` are exported too. The queries
are the one source of the widths: `(max-width: 759.98px)` and `(max-width: 599.98px)`, so a
window a fraction of a pixel under a width is below it, as `widthOf` says. patchbay's stylesheets
write them exactly, and `useMediaBreakpoint.test.tsx` fails on a stylesheet with any other width
or touch query; an app's own stylesheet writes them from `mediaQueries` too.

### `useLiveValue`

`useLiveValue(subscribe, read, onValue?)` reads a hot value (one that changes many times a second:
a level, a rate) outside React state, so the component never re-renders for it. `subscribe(listener)`
adds a listener that means a new value is ready and returns what removes it; `read()` returns the
value. On subscribing, and on every call of the listener, it reads the value, keeps it in the ref it
returns and passes it to `onValue`, which paints it through refs (sets a text node, a CSS variable).

- It subscribes in a layout effect, so the first paint shows the value, and unsubscribes on
  unmount; a call that comes after that is ignored.
- `read` and `onValue` may change every render without subscribing again. A new `subscribe`
  subscribes afresh and reads at once, so pass a stable one (a store's own method, or one kept in a
  ref or memo).
- It throttles nothing: `onValue` runs on every notification. A painter that needs a frame asks for
  one itself, as [`Meter`](graph.md#meter) does.

### `useToasts`

`useToasts({ duration?, coalesceWindow?, visible?, now? })` holds a queue of toasts and returns
`{ toasts, show, dismiss, clear, toasterProps }`; `<Toaster {...toasts.toasterProps} />` draws it
([`Toaster`](#news-and-state)). The wording is the app's; the queue's mechanics are here.

- **`show({ tone, text, key?, action?, duration? })`** adds a toast as the newest and returns its
  id. `text` is any node. A toast shown under the same `key` within `coalesceWindow` (5000 ms) of
  that key's last showing is the same toast: its count goes up (drawn `×n`), it takes the newest
  tone, text and action, becomes the newest and starts its time afresh. Without a key a toast never
  coalesces.
- **Expiry:** each toast lasts `duration` (8000 ms), or its own `duration` (`Infinity` keeps it until
  dismissed), on the monotonic clock (`performance.now`, or `now` in tests); one timer waits for the
  soonest, and is set again if it fires before the clock says that toast is over. While the
  `Toaster` holds the queue (hovered or focused) none expires; letting go moves each expiry on by
  the time it was held (since the hold began, or since it was last shown if that came later), so no
  toast goes while the person reads it.
- **Shown:** the newest `visible` (4), oldest first, are `toasterProps.toasts`; the older ones are
  counted in `toasterProps.more` ("and n more") and still expire.
- `toasts` is the whole queue, oldest first; `dismiss(id)` and `clear()` take toasts away. `show`,
  `dismiss`, `clear` and `toasterProps` keep their identity while nothing changes.

The queue is pure and exported for use outside React: `addToast`, `dismissToast`, `clearToasts`,
`holdToasts`, `expireToasts`, `nextToastExpiry` and `visibleToasts` each take the queue (from
`emptyToastQueue`) and the time and return a new queue, and `toastDefaults` holds the three
defaults.
