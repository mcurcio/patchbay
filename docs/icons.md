# Icons

patchbay's icon set (`@mcurcio/patchbay/icons`): about 120 general UI icons, each its own named
component, `<Name>Glyph`. Each is a [Lucide](https://lucide.dev) icon (lucide-react, ISC) drawn on
the glyph grid ([F50](foundations.md#glyphs)), so the set, patchbay's own controls and an app's own
[`Glyph`](components.md#actions)s look as one.

```tsx
import { SaveGlyph, WarningGlyph } from "@mcurcio/patchbay/icons";
import { IconButton } from "@mcurcio/patchbay/primitives";

<IconButton label="Save">
  <SaveGlyph />
</IconButton>
<WarningGlyph title="Out of date" />
```

## How an icon draws

- **The box** is the glyph box, `--pb-glyph` (16 px): the SVG's width and height in CSS, so a brand
  that changes the token changes every icon. Lucide's own 24-unit grid sits in it, its lines within
  its middle 20 units (about 13.3 px of the 16).
- **The stroke** is 1.75 px on the screen whatever the box (Lucide's `nonScalingStroke`, its
  replacement for the deprecated `absoluteStrokeWidth`), with Lucide's round caps and joins, in `currentColor`, unfilled: the icon takes the text colour
  of what it sits in, so a tone, hover or forced colours reach it with no prop.
- **Hidden by default.** An icon is `aria-hidden` and never focused: on a control the control's name
  carries its meaning ([F49](foundations.md#glyphs)), as an `IconButton`'s `label` does.
- **Named when it stands alone.** An icon that means something by itself (a state mark beside a
  row, with no word) takes `title`: it is then an image (`role="img"`) named by the title, which is
  also its tooltip. `aria-label` or `aria-labelledby` name it the same way, without a tooltip.
- `className` is added to its own classes: the set's `pb-icon`, the icon's own from its name
  (`pb-close-glyph`, `pb-zoom-in-glyph`), and Lucide's `lucide lucide-<name>`; other
  native `svg` props, `ref` included, pass through. Its type is `IconGlyphProps`. It does not shrink
  in a row of words.
- **Only what an app imports ships.** lucide-react is a dependency of patchbay's, not bundled into
  it: `dist/icons.js` imports each icon from `lucide-react`, and marks every one free of side
  effects, so an app's bundler keeps the icons the app uses and drops the rest.

An icon the set lacks: draw it with `Glyph` (the same grid, at 16 units), or ask for it to join the
set. A name in the set says what the icon is for (`AddGlyph`, `WarningGlyph`), not Lucide's name for
its picture; the table gives both.

## One meaning, one icon

Every symbol patchbay draws is from the set ([F51](foundations.md#glyphs)), and each meaning has
one icon, so an app that follows the same list looks as one with patchbay:

| Meaning | Icon | Drawn by |
|---|---|---|
| Close what the person opened; dismiss news | `CloseGlyph` (`x`) | Dialog, Sheet, AppShell's inspector, Banner, Toaster |
| Delete for good, remove for good | `DeleteGlyph` (`trash`) | An app's delete action (the IconButton stories' `Danger`) |
| Take one away, not for good; zoom out | `RemoveGlyph` (`minus`); `ZoomOutGlyph` | CanvasTools (zoom out) |
| Make smaller, fold | `CollapseGlyph`; a chevron | DiffView's fold, `ChevronRightGlyph` (turned when open); the drawer's, `ChevronUpGlyph` and `ChevronDownGlyph` |
| A warning | `WarningGlyph` (`triangle-exclamation-point`) | WarnMark, a `warning` diagnostic |
| An error | `ErrorGlyph` (`circle-x`) | An `error` diagnostic |
| Information | `InfoGlyph` (`info`) | An `info` diagnostic |
| A severity or state the component does not know | `HelpGlyph` (`circle-question-mark`), in `--pb-muted` | Any other diagnostic severity |
| The theme | `ContrastGlyph` | ThemeSwitch |
| The canvas tools | `ZoomInGlyph`, `ZoomOutGlyph`, `FitGlyph`, `GridGlyph` (tidy), `MapGlyph` (minimap) | CanvasTools |

**Trash for delete.** An action that deletes for good, a node, a file, a saved thing, draws
`DeleteGlyph` (in a `danger` IconButton where it acts at once); `CloseGlyph` never means delete,
and a minus means less (zoom out, one fewer), never gone. A word button (ChangeList's "Drop")
needs no icon.

## The set

Every icon, grouped by what it is for. A unit test (`src/icons/glyphs/Glyphs.test.tsx`) holds this
list and the layer's exports to each other, and each row to the Lucide icon it draws; Storybook's
Icons catalogue shows them all, searchable by name, under each brand and theme.

### Editing

| Glyph | Lucide icon | For |
|---|---|---|
| `AddGlyph` | `plus` | Add a node, a row, an item |
| `RemoveGlyph` | `minus` | Take one away |
| `EditGlyph` | `pencil` | Edit in place |
| `DeleteGlyph` | `trash` | Delete for good |
| `CopyGlyph` | `copy` | Copy |
| `CutGlyph` | `scissors` | Cut |
| `PasteGlyph` | `clipboard-paste` | Paste |
| `SaveGlyph` | `save` | Save |
| `UndoGlyph` | `undo-2` | Undo |
| `RedoGlyph` | `redo-2` | Redo |
| `LinkGlyph` | `link` | Connect, link |
| `UnlinkGlyph` | `unlink` | Disconnect, unlink |
| `LockGlyph` | `lock` | Locked; lock |
| `UnlockGlyph` | `lock-open` | Unlocked; unlock |
| `ShowGlyph` | `eye` | Show, visible |
| `HideGlyph` | `eye-off` | Hide, hidden |
| `GripGlyph` | `grip-vertical` | A drag handle |
| `SettingsGlyph` | `settings` | Settings |
| `SlidersGlyph` | `sliders-horizontal` | Adjust, parameters |
| `ToggleGlyph` | `toggle-right` | A setting on or off |
| `WandGlyph` | `wand-sparkles` | Do it for me: tidy, fix |
| `SparklesGlyph` | `sparkles` | Suggested, new |

### Finding and sorting

| Glyph | Lucide icon | For |
|---|---|---|
| `SearchGlyph` | `search` | Search, find |
| `SearchOffGlyph` | `search-x` | Nothing found; clear the search |
| `FilterGlyph` | `funnel` | Filter |
| `SortAscendingGlyph` | `arrow-up-narrow-wide` | Sorted ascending |
| `SortDescendingGlyph` | `arrow-down-wide-narrow` | Sorted descending |
| `HistoryGlyph` | `history` | History, earlier versions |
| `RefreshGlyph` | `refresh-cw` | Refresh, reload |

### Menus and windows

| Glyph | Lucide icon | For |
|---|---|---|
| `CloseGlyph` | `x` | Close, dismiss |
| `MenuGlyph` | `menu` | The app's menu |
| `MoreHorizontalGlyph` | `ellipsis` | More actions |
| `MoreVerticalGlyph` | `ellipsis-vertical` | More actions, in a row |
| `ExternalLinkGlyph` | `external-link` | Opens elsewhere |
| `ExpandGlyph` | `expand` | Make bigger |
| `CollapseGlyph` | `shrink` | Make smaller |
| `SidebarLeftGlyph` | `panel-left` | The start side panel |
| `SidebarRightGlyph` | `panel-right` | The end side panel (an inspector) |
| `PanelBottomGlyph` | `panel-bottom` | The bottom panel (a drawer) |
| `LayoutGlyph` | `layout-dashboard` | A layout, a dashboard |
| `ListGlyph` | `list` | Shown as a list |
| `GridGlyph` | `layout-grid` | Shown as a grid; tidy into one |
| `LayersGlyph` | `layers` | Layers, stacked |

### The view

| Glyph | Lucide icon | For |
|---|---|---|
| `ZoomInGlyph` | `zoom-in` | Zoom in |
| `ZoomOutGlyph` | `zoom-out` | Zoom out |
| `FitGlyph` | `maximize` | Fit the view to everything |
| `MapGlyph` | `map` | A minimap, an overview |

### Arrows and chevrons

| Glyph | Lucide icon | For |
|---|---|---|
| `ChevronUpGlyph` | `chevron-up` | Open upward; fold up |
| `ChevronDownGlyph` | `chevron-down` | Open downward; fold down |
| `ChevronLeftGlyph` | `chevron-left` | Back, previous |
| `ChevronRightGlyph` | `chevron-right` | Forward, next; a folded row |
| `ArrowUpGlyph` | `arrow-up` | Move up |
| `ArrowDownGlyph` | `arrow-down` | Move down |
| `ArrowLeftGlyph` | `arrow-left` | Move left; go back |
| `ArrowRightGlyph` | `arrow-right` | Move right; go on |

### Graphs

| Glyph | Lucide icon | For |
|---|---|---|
| `NodeGlyph` | `box` | A node |
| `PortGlyph` | `plug` | A port |
| `WireGlyph` | `spline` | A wire |
| `ActivityGlyph` | `activity` | Activity, a live signal |
| `GaugeGlyph` | `gauge` | A level, a meter |
| `ChartBarGlyph` | `chart-column` | A bar chart |
| `ChartLineGlyph` | `chart-line` | A line chart |

### State

| Glyph | Lucide icon | For |
|---|---|---|
| `CheckGlyph` | `check` | Done, OK |
| `CheckCircleGlyph` | `circle-check` | Succeeded |
| `WarningGlyph` | `triangle-exclamation-point` | A warning |
| `ErrorGlyph` | `circle-x` | An error, failed |
| `AlertGlyph` | `circle-exclamation-point` | Needs attention |
| `InfoGlyph` | `info` | Information |
| `HelpGlyph` | `circle-question-mark` | Help |
| `PendingGlyph` | `clock` | Pending, waiting |
| `LoaderGlyph` | `loader-circle` | Loading (an app turns it) |
| `OnlineGlyph` | `wifi` | Connected |
| `OfflineGlyph` | `wifi-off` | Offline, not connected |
| `PowerGlyph` | `power` | Power, on and off |
| `ZapGlyph` | `zap` | Live, fast, energy |
| `BellGlyph` | `bell` | Notifications |
| `FlagGlyph` | `flag` | Flagged |
| `PlusCircleGlyph` | `circle-plus` | Add, as a mark |
| `MinusCircleGlyph` | `circle-minus` | Remove, as a mark |

### Transport and media

| Glyph | Lucide icon | For |
|---|---|---|
| `PlayGlyph` | `play` | Play, start |
| `PauseGlyph` | `pause` | Pause |
| `StopGlyph` | `square` | Stop |
| `VolumeGlyph` | `volume-2` | Sound, volume |
| `MuteGlyph` | `volume-x` | Muted |
| `MicGlyph` | `mic` | A microphone, an input |
| `MusicGlyph` | `music` | Music |
| `VideoGlyph` | `video` | Video |
| `CameraGlyph` | `camera` | A camera, a snapshot |
| `ImageGlyph` | `image` | An image |

### Files and data

| Glyph | Lucide icon | For |
|---|---|---|
| `FileGlyph` | `file` | A file |
| `FileTextGlyph` | `file-text` | A text file, a document |
| `FolderGlyph` | `folder` | A folder |
| `FolderOpenGlyph` | `folder-open` | An open folder |
| `UploadGlyph` | `upload` | Upload, import |
| `DownloadGlyph` | `download` | Download, export |
| `ArchiveGlyph` | `archive` | Archive |
| `ClipboardGlyph` | `clipboard` | The clipboard |
| `PaperclipGlyph` | `paperclip` | An attachment |
| `PrinterGlyph` | `printer` | Print |

### Systems

| Glyph | Lucide icon | For |
|---|---|---|
| `TerminalGlyph` | `terminal` | A terminal, a log |
| `CodeGlyph` | `code` | Code, source |
| `DatabaseGlyph` | `database` | A database, storage |
| `ServerGlyph` | `server` | A server, a host |
| `CpuGlyph` | `cpu` | A processor, load |
| `KeyGlyph` | `key` | A key, a credential |
| `ShieldGlyph` | `shield` | Protected, security |

### People and messages

| Glyph | Lucide icon | For |
|---|---|---|
| `UserGlyph` | `user` | A person, an account |
| `UsersGlyph` | `users` | People, a team |
| `LogInGlyph` | `log-in` | Sign in |
| `LogOutGlyph` | `log-out` | Sign out |
| `MailGlyph` | `mail` | Mail |
| `MessageGlyph` | `message-square` | A message, a comment |
| `SendGlyph` | `send` | Send |
| `PhoneGlyph` | `phone` | A phone call |
| `ShareGlyph` | `share-2` | Share |

### Places and marks

| Glyph | Lucide icon | For |
|---|---|---|
| `HomeGlyph` | `house` | Home, the start |
| `CalendarGlyph` | `calendar` | A date |
| `GlobeGlyph` | `globe` | The web, a language |
| `MapPinGlyph` | `map-pin` | A place |
| `StarGlyph` | `star` | A favourite |
| `HeartGlyph` | `heart` | Liked |
| `BookmarkGlyph` | `bookmark` | Bookmarked |
| `TagGlyph` | `tag` | A tag, a label |
| `PinGlyph` | `pin` | Pinned |

### Themes

| Glyph | Lucide icon | For |
|---|---|---|
| `SunGlyph` | `sun` | Light |
| `MoonGlyph` | `moon` | Dark |
| `MonitorGlyph` | `monitor` | The system's choice; a screen |
| `ContrastGlyph` | `contrast` | The theme |
