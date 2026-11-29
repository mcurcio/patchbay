// A diagnostic's severity drawn as an icon of the set (docs/icons.md), so the severity never rests on colour alone: the
// mark both code views share, CodeEditor's gutter and DiagnosticList's rows. Internal to the composites; not exported
// from the layer. Hidden from screen readers: the words beside it, or the editor's description, say the severity.
import { ErrorGlyph, HelpGlyph, InfoGlyph, WarningGlyph } from "../../icons";
import type { CodeMarkLevel } from "./highlight";
import "./SeverityMark.css";

/** The icon each severity's mark draws. */
const icons = { error: ErrorGlyph, warning: WarningGlyph, info: InfoGlyph, other: HelpGlyph } as const;

export function SeverityMark({ level }: { level: CodeMarkLevel }) {
  const Icon = icons[level];
  return <Icon className="pb-severity-mark" data-mark={level} />;
}
