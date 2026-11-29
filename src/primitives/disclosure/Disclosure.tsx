// A collapsible section (docs/components.md#layout): a header button that shows or hides the body below it, WAI-ARIA's
// disclosure pattern. The button says aria-expanded and names the body it controls; its chevron, from the icon set,
// points to the inline end while closed and down while open. The open state is the app's when it passes `open`, else
// the section's own from `defaultOpen`. A closed body stays mounted, hidden, so what is in it (a draft, a scroll) is
// kept.
import { useId, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { ChevronRightGlyph } from "../../icons";
import "./Disclosure.css";

export type DisclosureProps = Omit<ComponentPropsWithRef<"div">, "title"> & {
  /** The header button's words, which also name it. */
  title: ReactNode;
  /** Open or closed, held by the app; with `onOpen`. Left out, the section holds it itself. */
  open?: boolean;
  /** Whether it starts open when it holds its own state; closed by default. */
  defaultOpen?: boolean;
  /** Called with the state a press asks for: true to open, false to close. */
  onOpen?: (open: boolean) => void;
  /** Wraps the header button in a heading of this level (h2 to h6); left out, the button stands alone. */
  level?: 2 | 3 | 4 | 5 | 6;
  /** A slot at the header's far end, outside the button: a count, a button that acts on the section. */
  actions?: ReactNode;
  /** The section's body, shown while open. */
  children?: ReactNode;
};

/** Draws a section whose body a press on its header shows or hides. */
export function Disclosure({
  title,
  open,
  defaultOpen = false,
  onOpen,
  level,
  actions,
  className,
  children,
  ...rest
}: DisclosureProps) {
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const bodyId = useId();
  const button = (
    <button
      type="button"
      className="pb-disclosure-button"
      aria-expanded={shown}
      aria-controls={bodyId}
      onClick={() => {
        if (open === undefined) setOwn(!shown);
        onOpen?.(!shown);
      }}
    >
      <ChevronRightGlyph className="pb-disclosure-chevron" />
      <span className="pb-disclosure-title">{title}</span>
    </button>
  );
  const Heading = level === undefined ? undefined : (`h${String(level)}` as "h2" | "h3" | "h4" | "h5" | "h6");
  return (
    <div
      {...rest}
      className={className === undefined ? "pb-disclosure" : `pb-disclosure ${className}`}
      data-open={shown || undefined}
    >
      <div className="pb-disclosure-header">
        {Heading === undefined ? button : <Heading className="pb-disclosure-heading">{button}</Heading>}
        {actions !== undefined && <div className="pb-disclosure-actions">{actions}</div>}
      </div>
      <div id={bodyId} className="pb-disclosure-body" hidden={!shown}>
        {children}
      </div>
    </div>
  );
}
