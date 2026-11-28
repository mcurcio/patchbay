// The icon set's one drawing (docs/icons.md, docs/foundations.md#glyphs, F50): a Lucide icon set in the glyph box
// (--pb-glyph, 16 px) at a 1.75 px stroke whatever the box's size (Lucide's nonScalingStroke), with Lucide's round
// caps and joins, in the current text colour. It is hidden from screen readers unless it is named (`title`,
// `aria-label` or `aria-labelledby`), as an icon on a control is named by the control (F49); a named one is an image.
import type { LucideIcon } from "lucide-react";
import type { ComponentPropsWithRef } from "react";
import "./IconGlyph.css";

/** The icon's width and height attributes, in px, for a page without the stylesheet (whose box is `--pb-glyph`). */
const BOX = 16;
/** The stroke every icon is drawn at, in px, whatever its box: the glyph grid's (F50). */
const STROKE = 1.75;

export type IconGlyphProps = Omit<ComponentPropsWithRef<"svg">, "viewBox" | "width" | "height" | "children"> & {
  /**
   * The icon's name, for an icon that means something alone (not on a named control): it is then an image
   * (`role="img"`) named by this, shown as its tooltip. `aria-label` or `aria-labelledby` name it the same way.
   */
  title?: string;
};

/** Makes one icon of the set: the Lucide icon `Icon` drawn on the glyph grid, its component named `name`. */
export function iconGlyph(Icon: LucideIcon, name: string) {
  // Its own class as well as the set's, for an app's stylesheet: CloseGlyph's is pb-close-glyph.
  const own = `pb-icon pb-${name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`;
  function IconGlyph({ title, className, ...rest }: IconGlyphProps) {
    const named = title !== undefined || rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined;
    return (
      <Icon
        role={named ? "img" : undefined}
        aria-hidden={named ? undefined : "true"}
        focusable="false"
        {...rest}
        className={className === undefined ? own : `${own} ${className}`}
        size={BOX}
        strokeWidth={STROKE}
        nonScalingStroke
      >
        {title !== undefined && <title>{title}</title>}
      </Icon>
    );
  }
  IconGlyph.displayName = name;
  return IconGlyph;
}
