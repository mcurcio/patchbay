// A reference to another thing (docs/components.md#actions): a button drawn as a link in a chip, naming the thing,
// that asks the app to select it (and, as the app chooses, show it). It sits inline in a sentence, a toast or a list
// row: its words take the size and line of the text around it, and on touch its hit area grows to a full target while
// its drawing does not. Every native button prop passes through, ref included.
import type { ComponentPropsWithRef, ReactNode } from "react";
import "./EntityLink.css";

/** The name's face: ui (the default) for a name in words, code for one written as code; others draw as ui. */
export type EntityLinkFont = "ui" | "code" | (string & {});

export type EntityLinkProps = Omit<ComponentPropsWithRef<"button">, "onSelect" | "children"> & {
  /** The thing's name, which also names the button. */
  children: ReactNode;
  /** Asks the app to select the thing; called on a press, unless an `onClick` prevented it. */
  onSelect?: () => void;
  /** A glyph before the name, of the icon set; hidden from screen readers. */
  icon?: ReactNode;
  /** The name's face. */
  font?: EntityLinkFont;
};

/** Draws a link-styled chip that names a thing and asks the app to select it. */
export function EntityLink({
  children,
  onSelect,
  icon,
  font = "ui",
  type = "button",
  className,
  onClick,
  ...rest
}: EntityLinkProps) {
  return (
    <button
      {...rest}
      type={type}
      className={className === undefined ? "pb-entity-link" : `pb-entity-link ${className}`}
      data-font={font}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onSelect?.();
      }}
    >
      {icon !== undefined && (
        <span className="pb-entity-link-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="pb-entity-link-name">{children}</span>
    </button>
  );
}
