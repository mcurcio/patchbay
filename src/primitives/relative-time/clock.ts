// The clock every RelativeTime reads (docs/components.md#text-and-facts, RelativeTime): one timer per period, shared
// by every text that ticks at that period, so a list of five hundred times runs one or two timers, not five hundred.
// A period's timer starts with its first listener and stops with its last; each tick calls every listener in one task,
// so React renders the texts that changed together.

const listeners = new Map<number, Set<() => void>>();
const timers = new Map<number, ReturnType<typeof setInterval>>();

/** Calls `listener` every `period` ms on the timer shared by every listener of that period; returns the unsubscribe. */
export function onTick(period: number, listener: () => void): () => void {
  let set = listeners.get(period);
  if (set === undefined) {
    set = new Set();
    listeners.set(period, set);
  }
  set.add(listener);
  if (!timers.has(period)) {
    const ticking = set;
    timers.set(
      period,
      setInterval(() => {
        for (const each of [...ticking]) each();
      }, period),
    );
  }
  return () => {
    const own = listeners.get(period);
    own?.delete(listener);
    if (own !== undefined && own.size === 0) {
      clearInterval(timers.get(period));
      timers.delete(period);
      listeners.delete(period);
    }
  };
}
