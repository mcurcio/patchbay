// The icon set (docs/icons.md): one component per icon, each a Lucide icon drawn on the glyph grid by iconGlyph.
// docs/icons.md lists every one, and Glyphs.test.tsx holds the list and these exports to each other.
import {
  ActivityIcon,
  ArchiveIcon,
  ArrowDownIcon,
  ArrowDownWideNarrowIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowUpNarrowWideIcon,
  BellIcon,
  BookmarkIcon,
  BoxIcon,
  CalendarIcon,
  CameraIcon,
  ChartColumnIcon,
  ChartLineIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  CircleCheckIcon,
  CircleExclamationPointIcon,
  CircleMinusIcon,
  CirclePlusIcon,
  CircleQuestionMarkIcon,
  CircleXIcon,
  ClipboardIcon,
  ClipboardPasteIcon,
  ClockIcon,
  CodeIcon,
  ContrastIcon,
  CopyIcon,
  CpuIcon,
  DatabaseIcon,
  DownloadIcon,
  EllipsisIcon,
  EllipsisVerticalIcon,
  ExpandIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  FileIcon,
  FileTextIcon,
  FlagIcon,
  FolderIcon,
  FolderOpenIcon,
  FunnelIcon,
  GaugeIcon,
  GlobeIcon,
  GripVerticalIcon,
  HeartIcon,
  HistoryIcon,
  HouseIcon,
  ImageIcon,
  InfoIcon,
  KeyIcon,
  LayersIcon,
  LayoutDashboardIcon,
  LayoutGridIcon,
  LinkIcon,
  ListIcon,
  LoaderCircleIcon,
  LockIcon,
  LockOpenIcon,
  LogInIcon,
  LogOutIcon,
  MailIcon,
  MapIcon,
  MapPinIcon,
  MaximizeIcon,
  MenuIcon,
  MessageSquareIcon,
  MicIcon,
  MinusIcon,
  MonitorIcon,
  MoonIcon,
  MusicIcon,
  PanelBottomIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PaperclipIcon,
  PauseIcon,
  PencilIcon,
  PhoneIcon,
  PinIcon,
  PlayIcon,
  PlugIcon,
  PlusIcon,
  PowerIcon,
  PrinterIcon,
  Redo2Icon,
  RefreshCwIcon,
  SaveIcon,
  ScissorsIcon,
  SearchIcon,
  SearchXIcon,
  SendIcon,
  ServerIcon,
  SettingsIcon,
  Share2Icon,
  ShieldIcon,
  ShrinkIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  SplineIcon,
  SquareIcon,
  StarIcon,
  SunIcon,
  TagIcon,
  TerminalIcon,
  ToggleRightIcon,
  TrashIcon,
  TriangleExclamationPointIcon,
  Undo2Icon,
  UnlinkIcon,
  UploadIcon,
  UserIcon,
  UsersIcon,
  VideoIcon,
  Volume2Icon,
  VolumeXIcon,
  WandSparklesIcon,
  WifiIcon,
  WifiOffIcon,
  XIcon,
  ZapIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { iconGlyph } from "./iconGlyph";

// Editing
/** Add a node, a row, an item: Lucide's `plus`. */
export const AddGlyph = /* @__PURE__ */ iconGlyph(PlusIcon, "AddGlyph");
/** Take one away: Lucide's `minus`. */
export const RemoveGlyph = /* @__PURE__ */ iconGlyph(MinusIcon, "RemoveGlyph");
/** Edit in place: Lucide's `pencil`. */
export const EditGlyph = /* @__PURE__ */ iconGlyph(PencilIcon, "EditGlyph");
/** Delete for good: Lucide's `trash`. */
export const DeleteGlyph = /* @__PURE__ */ iconGlyph(TrashIcon, "DeleteGlyph");
/** Copy: Lucide's `copy`. */
export const CopyGlyph = /* @__PURE__ */ iconGlyph(CopyIcon, "CopyGlyph");
/** Cut: Lucide's `scissors`. */
export const CutGlyph = /* @__PURE__ */ iconGlyph(ScissorsIcon, "CutGlyph");
/** Paste: Lucide's `clipboard-paste`. */
export const PasteGlyph = /* @__PURE__ */ iconGlyph(ClipboardPasteIcon, "PasteGlyph");
/** Save: Lucide's `save`. */
export const SaveGlyph = /* @__PURE__ */ iconGlyph(SaveIcon, "SaveGlyph");
/** Undo: Lucide's `undo-2`. */
export const UndoGlyph = /* @__PURE__ */ iconGlyph(Undo2Icon, "UndoGlyph");
/** Redo: Lucide's `redo-2`. */
export const RedoGlyph = /* @__PURE__ */ iconGlyph(Redo2Icon, "RedoGlyph");
/** Connect, link: Lucide's `link`. */
export const LinkGlyph = /* @__PURE__ */ iconGlyph(LinkIcon, "LinkGlyph");
/** Disconnect, unlink: Lucide's `unlink`. */
export const UnlinkGlyph = /* @__PURE__ */ iconGlyph(UnlinkIcon, "UnlinkGlyph");
/** Locked; lock: Lucide's `lock`. */
export const LockGlyph = /* @__PURE__ */ iconGlyph(LockIcon, "LockGlyph");
/** Unlocked; unlock: Lucide's `lock-open`. */
export const UnlockGlyph = /* @__PURE__ */ iconGlyph(LockOpenIcon, "UnlockGlyph");
/** Show, visible: Lucide's `eye`. */
export const ShowGlyph = /* @__PURE__ */ iconGlyph(EyeIcon, "ShowGlyph");
/** Hide, hidden: Lucide's `eye-off`. */
export const HideGlyph = /* @__PURE__ */ iconGlyph(EyeOffIcon, "HideGlyph");
/** A drag handle: Lucide's `grip-vertical`. */
export const GripGlyph = /* @__PURE__ */ iconGlyph(GripVerticalIcon, "GripGlyph");
/** Settings: Lucide's `settings`. */
export const SettingsGlyph = /* @__PURE__ */ iconGlyph(SettingsIcon, "SettingsGlyph");
/** Adjust, parameters: Lucide's `sliders-horizontal`. */
export const SlidersGlyph = /* @__PURE__ */ iconGlyph(SlidersHorizontalIcon, "SlidersGlyph");
/** A setting on or off: Lucide's `toggle-right`. */
export const ToggleGlyph = /* @__PURE__ */ iconGlyph(ToggleRightIcon, "ToggleGlyph");
/** Do it for me: tidy, fix: Lucide's `wand-sparkles`. */
export const WandGlyph = /* @__PURE__ */ iconGlyph(WandSparklesIcon, "WandGlyph");
/** Suggested, new: Lucide's `sparkles`. */
export const SparklesGlyph = /* @__PURE__ */ iconGlyph(SparklesIcon, "SparklesGlyph");

// Finding and sorting
/** Search, find: Lucide's `search`. */
export const SearchGlyph = /* @__PURE__ */ iconGlyph(SearchIcon, "SearchGlyph");
/** Nothing found; clear the search: Lucide's `search-x`. */
export const SearchOffGlyph = /* @__PURE__ */ iconGlyph(SearchXIcon, "SearchOffGlyph");
/** Filter: Lucide's `funnel`. */
export const FilterGlyph = /* @__PURE__ */ iconGlyph(FunnelIcon, "FilterGlyph");
/** Sorted ascending: Lucide's `arrow-up-narrow-wide`. */
export const SortAscendingGlyph = /* @__PURE__ */ iconGlyph(ArrowUpNarrowWideIcon, "SortAscendingGlyph");
/** Sorted descending: Lucide's `arrow-down-wide-narrow`. */
export const SortDescendingGlyph = /* @__PURE__ */ iconGlyph(ArrowDownWideNarrowIcon, "SortDescendingGlyph");
/** History, earlier versions: Lucide's `history`. */
export const HistoryGlyph = /* @__PURE__ */ iconGlyph(HistoryIcon, "HistoryGlyph");
/** Refresh, reload: Lucide's `refresh-cw`. */
export const RefreshGlyph = /* @__PURE__ */ iconGlyph(RefreshCwIcon, "RefreshGlyph");

// Menus and windows
/** Close, dismiss: Lucide's `x`. */
export const CloseGlyph = /* @__PURE__ */ iconGlyph(XIcon, "CloseGlyph");
/** The app's menu: Lucide's `menu`. */
export const MenuGlyph = /* @__PURE__ */ iconGlyph(MenuIcon, "MenuGlyph");
/** More actions: Lucide's `ellipsis`. */
export const MoreHorizontalGlyph = /* @__PURE__ */ iconGlyph(EllipsisIcon, "MoreHorizontalGlyph");
/** More actions, in a row: Lucide's `ellipsis-vertical`. */
export const MoreVerticalGlyph = /* @__PURE__ */ iconGlyph(EllipsisVerticalIcon, "MoreVerticalGlyph");
/** Opens elsewhere: Lucide's `external-link`. */
export const ExternalLinkGlyph = /* @__PURE__ */ iconGlyph(ExternalLinkIcon, "ExternalLinkGlyph");
/** Make bigger: Lucide's `expand`. */
export const ExpandGlyph = /* @__PURE__ */ iconGlyph(ExpandIcon, "ExpandGlyph");
/** Make smaller: Lucide's `shrink`. */
export const CollapseGlyph = /* @__PURE__ */ iconGlyph(ShrinkIcon, "CollapseGlyph");
/** The start side panel: Lucide's `panel-left`. */
export const SidebarLeftGlyph = /* @__PURE__ */ iconGlyph(PanelLeftIcon, "SidebarLeftGlyph");
/** The end side panel (an inspector): Lucide's `panel-right`. */
export const SidebarRightGlyph = /* @__PURE__ */ iconGlyph(PanelRightIcon, "SidebarRightGlyph");
/** The bottom panel (a drawer): Lucide's `panel-bottom`. */
export const PanelBottomGlyph = /* @__PURE__ */ iconGlyph(PanelBottomIcon, "PanelBottomGlyph");
/** A layout, a dashboard: Lucide's `layout-dashboard`. */
export const LayoutGlyph = /* @__PURE__ */ iconGlyph(LayoutDashboardIcon, "LayoutGlyph");
/** Shown as a list: Lucide's `list`. */
export const ListGlyph = /* @__PURE__ */ iconGlyph(ListIcon, "ListGlyph");
/** Shown as a grid; tidy into one: Lucide's `layout-grid`. */
export const GridGlyph = /* @__PURE__ */ iconGlyph(LayoutGridIcon, "GridGlyph");
/** Layers, stacked: Lucide's `layers`. */
export const LayersGlyph = /* @__PURE__ */ iconGlyph(LayersIcon, "LayersGlyph");

// The view
/** Zoom in: Lucide's `zoom-in`. */
export const ZoomInGlyph = /* @__PURE__ */ iconGlyph(ZoomInIcon, "ZoomInGlyph");
/** Zoom out: Lucide's `zoom-out`. */
export const ZoomOutGlyph = /* @__PURE__ */ iconGlyph(ZoomOutIcon, "ZoomOutGlyph");
/** Fit the view to everything: Lucide's `maximize`. */
export const FitGlyph = /* @__PURE__ */ iconGlyph(MaximizeIcon, "FitGlyph");
/** A minimap, an overview: Lucide's `map`. */
export const MapGlyph = /* @__PURE__ */ iconGlyph(MapIcon, "MapGlyph");

// Arrows and chevrons
/** Open upward; fold up: Lucide's `chevron-up`. */
export const ChevronUpGlyph = /* @__PURE__ */ iconGlyph(ChevronUpIcon, "ChevronUpGlyph");
/** Open downward; fold down: Lucide's `chevron-down`. */
export const ChevronDownGlyph = /* @__PURE__ */ iconGlyph(ChevronDownIcon, "ChevronDownGlyph");
/** Back, previous: Lucide's `chevron-left`. */
export const ChevronLeftGlyph = /* @__PURE__ */ iconGlyph(ChevronLeftIcon, "ChevronLeftGlyph");
/** Forward, next; a folded row: Lucide's `chevron-right`. */
export const ChevronRightGlyph = /* @__PURE__ */ iconGlyph(ChevronRightIcon, "ChevronRightGlyph");
/** Move up: Lucide's `arrow-up`. */
export const ArrowUpGlyph = /* @__PURE__ */ iconGlyph(ArrowUpIcon, "ArrowUpGlyph");
/** Move down: Lucide's `arrow-down`. */
export const ArrowDownGlyph = /* @__PURE__ */ iconGlyph(ArrowDownIcon, "ArrowDownGlyph");
/** Move left; go back: Lucide's `arrow-left`. */
export const ArrowLeftGlyph = /* @__PURE__ */ iconGlyph(ArrowLeftIcon, "ArrowLeftGlyph");
/** Move right; go on: Lucide's `arrow-right`. */
export const ArrowRightGlyph = /* @__PURE__ */ iconGlyph(ArrowRightIcon, "ArrowRightGlyph");

// Graphs
/** A node: Lucide's `box`. */
export const NodeGlyph = /* @__PURE__ */ iconGlyph(BoxIcon, "NodeGlyph");
/** A port: Lucide's `plug`. */
export const PortGlyph = /* @__PURE__ */ iconGlyph(PlugIcon, "PortGlyph");
/** A wire: Lucide's `spline`. */
export const WireGlyph = /* @__PURE__ */ iconGlyph(SplineIcon, "WireGlyph");
/** Activity, a live signal: Lucide's `activity`. */
export const ActivityGlyph = /* @__PURE__ */ iconGlyph(ActivityIcon, "ActivityGlyph");
/** A level, a meter: Lucide's `gauge`. */
export const GaugeGlyph = /* @__PURE__ */ iconGlyph(GaugeIcon, "GaugeGlyph");
/** A bar chart: Lucide's `chart-column`. */
export const ChartBarGlyph = /* @__PURE__ */ iconGlyph(ChartColumnIcon, "ChartBarGlyph");
/** A line chart: Lucide's `chart-line`. */
export const ChartLineGlyph = /* @__PURE__ */ iconGlyph(ChartLineIcon, "ChartLineGlyph");

// State
/** Done, OK: Lucide's `check`. */
export const CheckGlyph = /* @__PURE__ */ iconGlyph(CheckIcon, "CheckGlyph");
/** Succeeded: Lucide's `circle-check`. */
export const CheckCircleGlyph = /* @__PURE__ */ iconGlyph(CircleCheckIcon, "CheckCircleGlyph");
/** A warning: Lucide's `triangle-exclamation-point`. */
export const WarningGlyph = /* @__PURE__ */ iconGlyph(TriangleExclamationPointIcon, "WarningGlyph");
/** An error, failed: Lucide's `circle-x`. */
export const ErrorGlyph = /* @__PURE__ */ iconGlyph(CircleXIcon, "ErrorGlyph");
/** Needs attention: Lucide's `circle-exclamation-point`. */
export const AlertGlyph = /* @__PURE__ */ iconGlyph(CircleExclamationPointIcon, "AlertGlyph");
/** Information: Lucide's `info`. */
export const InfoGlyph = /* @__PURE__ */ iconGlyph(InfoIcon, "InfoGlyph");
/** Help: Lucide's `circle-question-mark`. */
export const HelpGlyph = /* @__PURE__ */ iconGlyph(CircleQuestionMarkIcon, "HelpGlyph");
/** Pending, waiting: Lucide's `clock`. */
export const PendingGlyph = /* @__PURE__ */ iconGlyph(ClockIcon, "PendingGlyph");
/** Loading (an app turns it): Lucide's `loader-circle`. */
export const LoaderGlyph = /* @__PURE__ */ iconGlyph(LoaderCircleIcon, "LoaderGlyph");
/** Connected: Lucide's `wifi`. */
export const OnlineGlyph = /* @__PURE__ */ iconGlyph(WifiIcon, "OnlineGlyph");
/** Offline, not connected: Lucide's `wifi-off`. */
export const OfflineGlyph = /* @__PURE__ */ iconGlyph(WifiOffIcon, "OfflineGlyph");
/** Power, on and off: Lucide's `power`. */
export const PowerGlyph = /* @__PURE__ */ iconGlyph(PowerIcon, "PowerGlyph");
/** Live, fast, energy: Lucide's `zap`. */
export const ZapGlyph = /* @__PURE__ */ iconGlyph(ZapIcon, "ZapGlyph");
/** Notifications: Lucide's `bell`. */
export const BellGlyph = /* @__PURE__ */ iconGlyph(BellIcon, "BellGlyph");
/** Flagged: Lucide's `flag`. */
export const FlagGlyph = /* @__PURE__ */ iconGlyph(FlagIcon, "FlagGlyph");
/** Add, as a mark: Lucide's `circle-plus`. */
export const PlusCircleGlyph = /* @__PURE__ */ iconGlyph(CirclePlusIcon, "PlusCircleGlyph");
/** Remove, as a mark: Lucide's `circle-minus`. */
export const MinusCircleGlyph = /* @__PURE__ */ iconGlyph(CircleMinusIcon, "MinusCircleGlyph");

// Transport and media
/** Play, start: Lucide's `play`. */
export const PlayGlyph = /* @__PURE__ */ iconGlyph(PlayIcon, "PlayGlyph");
/** Pause: Lucide's `pause`. */
export const PauseGlyph = /* @__PURE__ */ iconGlyph(PauseIcon, "PauseGlyph");
/** Stop: Lucide's `square`. */
export const StopGlyph = /* @__PURE__ */ iconGlyph(SquareIcon, "StopGlyph");
/** Sound, volume: Lucide's `volume-2`. */
export const VolumeGlyph = /* @__PURE__ */ iconGlyph(Volume2Icon, "VolumeGlyph");
/** Muted: Lucide's `volume-x`. */
export const MuteGlyph = /* @__PURE__ */ iconGlyph(VolumeXIcon, "MuteGlyph");
/** A microphone, an input: Lucide's `mic`. */
export const MicGlyph = /* @__PURE__ */ iconGlyph(MicIcon, "MicGlyph");
/** Music: Lucide's `music`. */
export const MusicGlyph = /* @__PURE__ */ iconGlyph(MusicIcon, "MusicGlyph");
/** Video: Lucide's `video`. */
export const VideoGlyph = /* @__PURE__ */ iconGlyph(VideoIcon, "VideoGlyph");
/** A camera, a snapshot: Lucide's `camera`. */
export const CameraGlyph = /* @__PURE__ */ iconGlyph(CameraIcon, "CameraGlyph");
/** An image: Lucide's `image`. */
export const ImageGlyph = /* @__PURE__ */ iconGlyph(ImageIcon, "ImageGlyph");

// Files and data
/** A file: Lucide's `file`. */
export const FileGlyph = /* @__PURE__ */ iconGlyph(FileIcon, "FileGlyph");
/** A text file, a document: Lucide's `file-text`. */
export const FileTextGlyph = /* @__PURE__ */ iconGlyph(FileTextIcon, "FileTextGlyph");
/** A folder: Lucide's `folder`. */
export const FolderGlyph = /* @__PURE__ */ iconGlyph(FolderIcon, "FolderGlyph");
/** An open folder: Lucide's `folder-open`. */
export const FolderOpenGlyph = /* @__PURE__ */ iconGlyph(FolderOpenIcon, "FolderOpenGlyph");
/** Upload, import: Lucide's `upload`. */
export const UploadGlyph = /* @__PURE__ */ iconGlyph(UploadIcon, "UploadGlyph");
/** Download, export: Lucide's `download`. */
export const DownloadGlyph = /* @__PURE__ */ iconGlyph(DownloadIcon, "DownloadGlyph");
/** Archive: Lucide's `archive`. */
export const ArchiveGlyph = /* @__PURE__ */ iconGlyph(ArchiveIcon, "ArchiveGlyph");
/** The clipboard: Lucide's `clipboard`. */
export const ClipboardGlyph = /* @__PURE__ */ iconGlyph(ClipboardIcon, "ClipboardGlyph");
/** An attachment: Lucide's `paperclip`. */
export const PaperclipGlyph = /* @__PURE__ */ iconGlyph(PaperclipIcon, "PaperclipGlyph");
/** Print: Lucide's `printer`. */
export const PrinterGlyph = /* @__PURE__ */ iconGlyph(PrinterIcon, "PrinterGlyph");

// Systems
/** A terminal, a log: Lucide's `terminal`. */
export const TerminalGlyph = /* @__PURE__ */ iconGlyph(TerminalIcon, "TerminalGlyph");
/** Code, source: Lucide's `code`. */
export const CodeGlyph = /* @__PURE__ */ iconGlyph(CodeIcon, "CodeGlyph");
/** A database, storage: Lucide's `database`. */
export const DatabaseGlyph = /* @__PURE__ */ iconGlyph(DatabaseIcon, "DatabaseGlyph");
/** A server, a host: Lucide's `server`. */
export const ServerGlyph = /* @__PURE__ */ iconGlyph(ServerIcon, "ServerGlyph");
/** A processor, load: Lucide's `cpu`. */
export const CpuGlyph = /* @__PURE__ */ iconGlyph(CpuIcon, "CpuGlyph");
/** A key, a credential: Lucide's `key`. */
export const KeyGlyph = /* @__PURE__ */ iconGlyph(KeyIcon, "KeyGlyph");
/** Protected, security: Lucide's `shield`. */
export const ShieldGlyph = /* @__PURE__ */ iconGlyph(ShieldIcon, "ShieldGlyph");

// People and messages
/** A person, an account: Lucide's `user`. */
export const UserGlyph = /* @__PURE__ */ iconGlyph(UserIcon, "UserGlyph");
/** People, a team: Lucide's `users`. */
export const UsersGlyph = /* @__PURE__ */ iconGlyph(UsersIcon, "UsersGlyph");
/** Sign in: Lucide's `log-in`. */
export const LogInGlyph = /* @__PURE__ */ iconGlyph(LogInIcon, "LogInGlyph");
/** Sign out: Lucide's `log-out`. */
export const LogOutGlyph = /* @__PURE__ */ iconGlyph(LogOutIcon, "LogOutGlyph");
/** Mail: Lucide's `mail`. */
export const MailGlyph = /* @__PURE__ */ iconGlyph(MailIcon, "MailGlyph");
/** A message, a comment: Lucide's `message-square`. */
export const MessageGlyph = /* @__PURE__ */ iconGlyph(MessageSquareIcon, "MessageGlyph");
/** Send: Lucide's `send`. */
export const SendGlyph = /* @__PURE__ */ iconGlyph(SendIcon, "SendGlyph");
/** A phone call: Lucide's `phone`. */
export const PhoneGlyph = /* @__PURE__ */ iconGlyph(PhoneIcon, "PhoneGlyph");
/** Share: Lucide's `share-2`. */
export const ShareGlyph = /* @__PURE__ */ iconGlyph(Share2Icon, "ShareGlyph");

// Places and marks
/** Home, the start: Lucide's `house`. */
export const HomeGlyph = /* @__PURE__ */ iconGlyph(HouseIcon, "HomeGlyph");
/** A date: Lucide's `calendar`. */
export const CalendarGlyph = /* @__PURE__ */ iconGlyph(CalendarIcon, "CalendarGlyph");
/** The web, a language: Lucide's `globe`. */
export const GlobeGlyph = /* @__PURE__ */ iconGlyph(GlobeIcon, "GlobeGlyph");
/** A place: Lucide's `map-pin`. */
export const MapPinGlyph = /* @__PURE__ */ iconGlyph(MapPinIcon, "MapPinGlyph");
/** A favourite: Lucide's `star`. */
export const StarGlyph = /* @__PURE__ */ iconGlyph(StarIcon, "StarGlyph");
/** Liked: Lucide's `heart`. */
export const HeartGlyph = /* @__PURE__ */ iconGlyph(HeartIcon, "HeartGlyph");
/** Bookmarked: Lucide's `bookmark`. */
export const BookmarkGlyph = /* @__PURE__ */ iconGlyph(BookmarkIcon, "BookmarkGlyph");
/** A tag, a label: Lucide's `tag`. */
export const TagGlyph = /* @__PURE__ */ iconGlyph(TagIcon, "TagGlyph");
/** Pinned: Lucide's `pin`. */
export const PinGlyph = /* @__PURE__ */ iconGlyph(PinIcon, "PinGlyph");

// Themes
/** Light: Lucide's `sun`. */
export const SunGlyph = /* @__PURE__ */ iconGlyph(SunIcon, "SunGlyph");
/** Dark: Lucide's `moon`. */
export const MoonGlyph = /* @__PURE__ */ iconGlyph(MoonIcon, "MoonGlyph");
/** The system's choice; a screen: Lucide's `monitor`. */
export const MonitorGlyph = /* @__PURE__ */ iconGlyph(MonitorIcon, "MonitorGlyph");
/** The theme: Lucide's `contrast`. */
export const ContrastGlyph = /* @__PURE__ */ iconGlyph(ContrastIcon, "ContrastGlyph");
