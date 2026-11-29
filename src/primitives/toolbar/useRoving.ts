// Toolbar's roving tab stop as a hook, so a group drawn on the same keys (ButtonGroup) shares it: one item holds the
// tab stop, kept as items come, go or are disabled; the arrows, Home and End move the focus; a text field keeps its own
// keys. roving.ts holds the rules; Toolbar.tsx and ButtonGroup.tsx wire it to their element.
import { useEffect, useRef, type FocusEvent, type KeyboardEvent } from "react";
import { editsText, items, moved, setTabStop } from "./roving";

export type RovingOrientation = "horizontal" | "vertical";

/**
 * Roving focus over the items inside the element `attach` is given (from the group's ref callback). `preferred` picks the item that takes the stop while none has had the focus (or the one that had it has gone); left
 * out, or finding none, the first item takes it.
 */
export function useRoving(orientation: RovingOrientation, preferred?: (all: HTMLElement[]) => HTMLElement | null) {
  const own = useRef<HTMLDivElement | null>(null);
  const current = useRef<HTMLElement | null>(null);

  // After every render, and whenever an item comes, goes or is enabled or disabled, one item holds the tab stop.
  useEffect(() => {
    const group = own.current;
    if (group === null) return;
    const settle = () => {
      const all = items(group);
      const kept = current.current !== null && all.includes(current.current) ? current.current : null;
      current.current = setTabStop(all, kept ?? preferred?.(all) ?? null);
    };
    settle();
    const watch = new MutationObserver(settle);
    watch.observe(group, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "href"] });
    return () => {
      watch.disconnect();
    };
  });

  function focus(event: FocusEvent<HTMLDivElement>) {
    const group = own.current;
    if (group === null) return;
    const all = items(group);
    if (event.target instanceof HTMLElement && all.includes(event.target)) {
      current.current = setTabStop(all, event.target);
    }
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    const group = own.current;
    if (event.defaultPrevented || group === null || event.altKey || event.ctrlKey || event.metaKey) return;
    // A press inside an input method's composition is the input method's (docs/ux-rules.md#focus-and-keyboard, U14).
    if (event.nativeEvent.isComposing || event.key === "Process") return;
    if (editsText(event.target as Element)) return;
    const all = items(group);
    const index = all.indexOf(event.target as HTMLElement);
    if (index === -1) return;
    const rtl = getComputedStyle(group).direction === "rtl";
    const next = moved(index, all.length, event.key, orientation, rtl);
    if (next === undefined) return;
    event.preventDefault();
    all[next]?.focus();
  }
  function attach(element: HTMLDivElement | null) {
    own.current = element;
  }
  return { attach, focus, key };
}
