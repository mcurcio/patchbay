// A button that copies a text (docs/components.md#actions, CopyButton): an IconButton showing ClipboardGlyph that
// writes its `text` to the clipboard (navigator.clipboard) on a press, shows CheckGlyph for a moment after, and says
// what happened in a polite live region beside it, there from the start (docs/ux-rules.md#feedback, U42). Where the
// clipboard is missing or refuses (no permission, an insecure page), it selects the text in the element the app names
// as its `target`, so the person can copy it with the keyboard, and says so. Every other IconButton prop passes
// through, ref included.
import { type MouseEvent, type RefObject, useEffect, useRef, useState } from "react";
import { CheckGlyph, ClipboardGlyph } from "../../icons";
import { IconButton, type IconButtonProps } from "../icon-button";
import "./CopyButton.css";

/** What a press did: `copied` to the clipboard, `selected` the target's text in its place, or `refused` both. */
export type CopyOutcome = "copied" | "selected" | "refused";

/** The button's own words, each replaceable. */
export interface CopyButtonLabels {
  /** The button's name and tooltip: "Copy". */
  copy: string;
  /** Said once the text is on the clipboard: "Copied". */
  copied: string;
  /** Said when the clipboard refused and the target's text is selected instead. */
  selected: string;
  /** Said when the clipboard refused and there is no target to select. */
  refused: string;
}

export const defaultCopyButtonLabels: CopyButtonLabels = {
  copy: "Copy",
  copied: "Copied",
  selected: "Could not copy; the text is selected, so copy it with the keyboard",
  refused: "Could not copy",
};

/** How long the check mark shows after a copy, in ms, unless `copiedFor` says otherwise. */
export const COPIED_FOR_MS = 2000;

export type CopyButtonProps = Omit<IconButtonProps, "children" | "label" | "busy" | "busyLabel"> & {
  /** The text a press copies. */
  text: string;
  /** The element that shows the text: selected when the clipboard refuses (an input's or textarea's value, or its text). */
  target?: RefObject<HTMLElement | null>;
  /** Called after each press with what it did. */
  onCopy?: (outcome: CopyOutcome) => void;
  /** How long the check mark shows after a copy, in ms; `COPIED_FOR_MS` by default. */
  copiedFor?: number;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<CopyButtonLabels>;
};

/** Writes `text` to the clipboard; false when there is none or it refuses. */
async function writeClipboard(text: string): Promise<boolean> {
  // The clipboard is absent outside a secure page, whatever the types say.
  const clipboard = (navigator as Partial<Navigator>).clipboard;
  if (clipboard === undefined) return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Selects the text an element shows: an input's or textarea's value (focusing it), else its contents. */
function selectText(element: HTMLElement): boolean {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    element.focus();
    element.select();
    return true;
  }
  const selection = window.getSelection();
  if (selection === null) return false;
  selection.selectAllChildren(element);
  return true;
}

/** Copies a text to the clipboard on a press, and says so. */
export function CopyButton({
  text,
  target,
  onCopy,
  copiedFor = COPIED_FOR_MS,
  labels,
  className,
  onClick,
  ...rest
}: CopyButtonProps) {
  const words = { ...defaultCopyButtonLabels, ...labels };
  const [copied, setCopied] = useState(false);
  const [said, setSaid] = useState("");
  const mounted = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  async function copy() {
    // Emptied first, so the same words said again are announced again.
    setSaid("");
    const outcome: CopyOutcome = (await writeClipboard(text))
      ? "copied"
      : target?.current != null && selectText(target.current)
        ? "selected"
        : "refused";
    if (!mounted.current) return;
    setSaid(words[outcome]);
    clearTimeout(timer.current);
    if (outcome === "copied") {
      setCopied(true);
      timer.current = setTimeout(() => {
        setCopied(false);
      }, copiedFor);
    } else {
      setCopied(false);
    }
    onCopy?.(outcome);
  }

  return (
    <>
      <IconButton
        {...rest}
        className={className === undefined ? "pb-copy-button" : `pb-copy-button ${className}`}
        label={words.copy}
        data-copied={copied ? "" : undefined}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (!event.defaultPrevented) void copy();
        }}
      >
        {copied ? <CheckGlyph /> : <ClipboardGlyph />}
      </IconButton>
      <span className="pb-copy-button-announce" aria-live="polite">
        {said}
      </span>
    </>
  );
}
