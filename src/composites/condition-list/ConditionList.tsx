// Conditions that hold or have held (docs/components.md#news-and-state, ConditionList): each one active (holding now)
// or settled (cleared), with how many times it began, when it last did, and its sentence; active ones first, then
// settled, each group latest first. An active condition is marked by its severity's icon (the set's, as EventLog's
// and DiagnosticList's), a settled one by CheckCircleGlyph with its words muted, so the state rests on the shape and
// on a word a screen reader reads, never on colour alone.
import { type ComponentPropsWithRef, type ReactNode, useMemo } from "react";
import { CheckCircleGlyph } from "../../icons";
import { EntityLink, RelativeTime } from "../../primitives";
import { markLevel } from "../code-editor";
import { SeverityMark } from "../code-editor/SeverityMark";
import "./ConditionList.css";

/** A condition's severity while active: `error`, `warning` (the default) and `info` have their marks; others the neutral one. */
export type ConditionSeverity = "error" | "warning" | "info" | (string & {});

/** One condition. */
export type Condition = {
  /** Unique among the conditions: the row's key. */
  id: string;
  /** Holding now (true) or settled. */
  active: boolean;
  /** How many times it began. */
  count: number;
  /** When it last began (or changed): a `Date`, ms since the epoch, or a string `Date` parses. */
  last: Date | number | string;
  /** What it is, as a sentence. */
  message: ReactNode;
  /** What it holds for, by name. */
  subject?: string;
  /** Its code, in code type. */
  code?: string;
  /** Its severity while active; `warning` by default. */
  severity?: ConditionSeverity;
};

/** The list's own words, each replaceable. */
export interface ConditionListLabels {
  /** The list's accessible name: "Conditions". */
  list: string;
  /** In place of the rows when there are none: "No conditions". */
  empty: string;
  /** An active condition's state, read before it: "Active". */
  active: string;
  /** A settled one's: "Settled". */
  settled: string;
  /** How many times it began: "once", "3 times". */
  count: (count: number) => string;
  /** The word before the last time: "last". */
  last: string;
}

export const defaultConditionListLabels: ConditionListLabels = {
  list: "Conditions",
  empty: "No conditions",
  active: "Active",
  settled: "Settled",
  count: (count) => (count === 1 ? "once" : `${String(count)} times`),
  last: "last",
};

export type ConditionListProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
  /** The conditions, in any order: drawn active first, then settled, each group latest first. */
  conditions: readonly Condition[];
  /** Called with a subject when its name is pressed; given, each subject is drawn as an `EntityLink`. */
  onSubject?: (subject: string, condition: Condition) => void;
  /** Draws a last time in the app's way; by default a `RelativeTime` ("3 min. ago"). */
  formatTime?: (time: Date) => ReactNode;
  /** Now, for the default times, when the app ticks the clock itself (`RelativeTime`'s `now`). */
  now?: number;
  /** The default times' locale (`RelativeTime`'s). */
  locale?: string;
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<ConditionListLabels>;
};

function dateOf(time: Date | number | string): Date {
  return time instanceof Date ? time : new Date(time);
}

/** The conditions active first, then settled, each group latest first, those of one time in the order given. */
export function conditionOrder(conditions: readonly Condition[]): Condition[] {
  return conditions
    .map((condition, index) => {
      const at = dateOf(condition.last).getTime();
      return { condition, index, at: Number.isFinite(at) ? at : -Infinity };
    })
    .sort((a, b) =>
      a.condition.active !== b.condition.active
        ? a.condition.active
          ? -1
          : 1
        : a.at === b.at
          ? a.index - b.index
          : b.at - a.at,
    )
    .map(({ condition }) => condition);
}

/** Lists conditions, active first, each with its count, last time and sentence. */
export function ConditionList({
  conditions,
  onSubject,
  formatTime,
  now,
  locale,
  labels,
  className,
  ...rest
}: ConditionListProps) {
  const words = { ...defaultConditionListLabels, ...labels };
  const ordered = useMemo(() => conditionOrder(conditions), [conditions]);
  return (
    <div
      {...rest}
      className={className === undefined ? "pb-condition-list" : `pb-condition-list ${className}`}
      data-empty={ordered.length === 0 ? "" : undefined}
    >
      {ordered.length === 0 ? (
        <p className="pb-condition-none">{words.empty}</p>
      ) : (
        <ul className="pb-condition-rows" aria-label={words.list}>
          {ordered.map((condition) => {
            const level = markLevel(condition.severity ?? "warning");
            const date = dateOf(condition.last);
            const subject = condition.subject;
            return (
              <li
                key={condition.id}
                className="pb-condition-row"
                data-state={condition.active ? "active" : "settled"}
                data-severity={condition.active ? level : undefined}
              >
                <span className="pb-condition-mark" aria-hidden="true">
                  {condition.active ? (
                    <SeverityMark level={level} />
                  ) : (
                    <CheckCircleGlyph className="pb-condition-settled-mark" />
                  )}
                </span>
                <span className="pb-condition-body">
                  <span className="pb-condition-state">{`${condition.active ? words.active : words.settled}: `}</span>
                  <span className="pb-condition-message">{condition.message}</span>
                  <span className="pb-condition-facts">
                    {condition.code !== undefined && condition.code !== "" && (
                      <code className="pb-condition-code">{condition.code}</code>
                    )}
                    {subject !== undefined && subject !== "" && (
                      <span className="pb-condition-subject">
                        {onSubject === undefined ? (
                          subject
                        ) : (
                          <EntityLink
                            onSelect={() => {
                              onSubject(subject, condition);
                            }}
                          >
                            {subject}
                          </EntityLink>
                        )}
                      </span>
                    )}
                    <span className="pb-condition-count">{words.count(condition.count)}</span>
                    <span className="pb-condition-last">
                      {`${words.last} `}
                      {formatTime === undefined ? (
                        <RelativeTime time={date} now={now} locale={locale} unitDisplay="short" />
                      ) : (
                        formatTime(date)
                      )}
                    </span>
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
