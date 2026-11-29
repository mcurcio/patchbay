// A log of what happened (docs/components.md#news-and-state, EventLog): timestamped entries, newest first, each with
// its severity's mark (the icon set's, as DiagnosticList's rows), a subject and a sentence. The app may narrow it by
// severity and by subject, held by the app: through its own controls in the `filters` slot, or through the built-in
// Selects shown for each filter whose change callback it gives. Times are said by RelativeTime (on its shared timers)
// unless the app formats them. Rows are memoised and filtering is computed once per change of the entries or the
// filters, so five hundred rows stay quick without virtualising. A count says how many are shown; with `live` the
// rows are a WAI-ARIA log, whose new entries a screen reader reads politely. With `maxBlockSize` the rows scroll in a
// box of their own under the head, a tab stop while it overflows, as DataTable's box is.
import { type ComponentPropsWithRef, type CSSProperties, memo, type ReactNode, useId, useMemo, useRef } from "react";
import { EntityLink, RelativeTime, Select, useScrollFocus } from "../../primitives";
import { markLevel } from "../code-editor";
import { SeverityMark } from "../code-editor/SeverityMark";
import "./EventLog.css";

/** An entry's severity: `error`, `warning` and `info` have their marks; any other is drawn with the neutral one. */
export type EventLogSeverity = "error" | "warning" | "info" | (string & {});

/** One thing that happened. */
export type EventLogEntry = {
  /** Unique among the entries: the row's key. */
  id: string;
  /** When: a `Date`, ms since the epoch, or a string `Date` parses. */
  time: Date | number | string;
  severity: EventLogSeverity;
  /** What it happened to, by name; the subject filter's values. */
  subject?: string;
  /** What happened, as a sentence. */
  message: ReactNode;
};

/** The log's own words, each replaceable. */
export interface EventLogLabels {
  /** The list's accessible name: "Events". */
  list: string;
  /** The count over the rows: "12 events", or while filtered "3 of 12 events". */
  count: (shown: number, total: number) => string;
  /** In place of the rows when there are none: "No events". */
  empty: string;
  /** In place of the rows when the filters leave none: "No events match the filters". */
  noMatch: string;
  /** A severity's word, read before each entry and in the severity filter: "Error", "Warning", "Info". */
  severity: (severity: string) => string;
  /** The built-in severity filter's name: "Severity". */
  severityFilter: string;
  /** Its choice of every severity: "All severities". */
  allSeverities: string;
  /** The built-in subject filter's name: "Subject". */
  subjectFilter: string;
  /** Its choice of every subject: "All subjects". */
  allSubjects: string;
}

const severityWords: Record<string, string> = { error: "Error", warning: "Warning", info: "Info" };

export const defaultEventLogLabels: EventLogLabels = {
  list: "Events",
  count: (shown, total) =>
    shown === total
      ? `${String(total)} ${total === 1 ? "event" : "events"}`
      : `${String(shown)} of ${String(total)} ${total === 1 ? "event" : "events"}`,
  empty: "No events",
  noMatch: "No events match the filters",
  severity: (severity) => severityWords[severity] ?? severity,
  severityFilter: "Severity",
  allSeverities: "All severities",
  subjectFilter: "Subject",
  allSubjects: "All subjects",
};

export type EventLogProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
  /** What happened, in any order: drawn newest first, entries of one time in the order given. */
  entries: readonly EventLogEntry[];
  /** Shows only the entries of this severity; empty or not given shows every one. */
  severity?: string;
  /** Asks to change the severity filter; given, the built-in severity Select is shown. */
  onSeverityChange?: (severity: string) => void;
  /** Shows only the entries about this subject; empty or not given shows every one. */
  subject?: string;
  /** Asks to change the subject filter; given, the built-in subject Select is shown. */
  onSubjectChange?: (subject: string) => void;
  /** A slot beside the count: the app's own filter controls, before any built-in one. */
  filters?: ReactNode;
  /** Called with a subject when its name is pressed; given, each subject is drawn as an `EntityLink`. */
  onSubject?: (subject: string, entry: EventLogEntry) => void;
  /** Draws a time in the app's way; by default a `RelativeTime` ("3 min. ago") with the absolute time as its title. */
  formatTime?: (time: Date) => ReactNode;
  /** Now, for the default times, when the app ticks the clock itself (`RelativeTime`'s `now`). */
  now?: number;
  /** The default times' locale (`RelativeTime`'s). */
  locale?: string;
  /** The rows are a WAI-ARIA log (`role="log"`): a screen reader reads new entries politely as they come. */
  live?: boolean;
  /**
   * The rows' box's largest block size (a CSS length; a number is px): given, the rows scroll in a box of their own
   * under the head, a region named by `labels.list` and a tab stop while it overflows. Not given, the log grows with its
   * rows and the scroll box is the app's.
   */
  maxBlockSize?: CSSProperties["maxBlockSize"];
  /** Words to replace; the rest keep their defaults. */
  labels?: Partial<EventLogLabels>;
};

const rank: Record<string, number> = { error: 0, warning: 1, info: 2 };

/** An entry's time in ms; one that is not a time sorts last. */
function timeOf(entry: EventLogEntry): number {
  const at = entry.time instanceof Date ? entry.time.getTime() : new Date(entry.time).getTime();
  return Number.isFinite(at) ? at : -Infinity;
}

/** The entries newest first, those of one time in the order given. */
export function eventLogOrder(entries: readonly EventLogEntry[]): EventLogEntry[] {
  return entries
    .map((entry, index) => ({ entry, index, at: timeOf(entry) }))
    .sort((a, b) => (a.at === b.at ? a.index - b.index : b.at - a.at))
    .map(({ entry }) => entry);
}

type RowProps = {
  entry: EventLogEntry;
  severityWord: string;
  onSubject?: (subject: string, entry: EventLogEntry) => void;
  formatTime?: (time: Date) => ReactNode;
  now?: number;
  locale?: string;
};

/** One entry; memoised, so a new entry or a tick of one time redraws that row alone. */
const EventRow = memo(function EventRow({ entry, severityWord, onSubject, formatTime, now, locale }: RowProps) {
  const level = markLevel(entry.severity);
  const date = entry.time instanceof Date ? entry.time : new Date(entry.time);
  const subject = entry.subject;
  return (
    <li className="pb-event-row" data-severity={level}>
      <span className="pb-event-mark" aria-hidden="true">
        <SeverityMark level={level} />
      </span>
      <span className="pb-event-severity">{`${severityWord}: `}</span>
      <span className="pb-event-time">
        {formatTime === undefined ? (
          <RelativeTime time={date} now={now} locale={locale} unitDisplay="short" />
        ) : (
          formatTime(date)
        )}
      </span>
      {subject !== undefined && subject !== "" && (
        <span className="pb-event-subject">
          {onSubject === undefined ? (
            subject
          ) : (
            <EntityLink
              onSelect={() => {
                onSubject(subject, entry);
              }}
            >
              {subject}
            </EntityLink>
          )}
        </span>
      )}
      <span className="pb-event-message">{entry.message}</span>
    </li>
  );
});

/** The rows' own scroll box: a named region, a tab stop while its content overflows (useScrollFocus). */
function EventScroll({
  maxBlockSize,
  label,
  children,
}: {
  maxBlockSize: CSSProperties["maxBlockSize"];
  label: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useScrollFocus(box);
  return (
    <div ref={box} className="pb-event-scroll" role="region" aria-label={label} style={{ maxBlockSize }}>
      {children}
    </div>
  );
}

/** Lists what happened, newest first, under a count and the filters. */
export function EventLog({
  entries,
  severity = "",
  onSeverityChange,
  subject = "",
  onSubjectChange,
  filters,
  onSubject,
  formatTime,
  now,
  locale,
  live = false,
  maxBlockSize,
  labels,
  className,
  ...rest
}: EventLogProps) {
  const words = { ...defaultEventLogLabels, ...labels };
  const countId = useId();
  const ordered = useMemo(() => eventLogOrder(entries), [entries]);
  const shown = useMemo(
    () =>
      ordered.filter(
        (entry) => (severity === "" || entry.severity === severity) && (subject === "" || entry.subject === subject),
      ),
    [ordered, severity, subject],
  );
  const severities = useMemo(() => {
    const found = [...new Set(entries.map((entry) => entry.severity))];
    if (severity !== "" && !found.includes(severity)) found.push(severity);
    return found.sort((a, b) => (rank[a] ?? 3) - (rank[b] ?? 3));
  }, [entries, severity]);
  const subjects = useMemo(() => {
    const found = [
      ...new Set(
        entries.flatMap((entry) => (entry.subject === undefined || entry.subject === "" ? [] : [entry.subject])),
      ),
    ];
    if (subject !== "" && !found.includes(subject)) found.push(subject);
    return found.sort((a, b) => a.localeCompare(b));
  }, [entries, subject]);

  const rows = (
    <ol className="pb-event-rows" aria-label={words.list}>
      {shown.map((entry) => (
        <EventRow
          key={entry.id}
          entry={entry}
          severityWord={words.severity(entry.severity)}
          onSubject={onSubject}
          formatTime={formatTime}
          now={now}
          locale={locale}
        />
      ))}
    </ol>
  );

  const body = live ? (
    <div className="pb-event-live" role="log" aria-labelledby={countId}>
      {rows}
    </div>
  ) : (
    shown.length > 0 && rows
  );

  return (
    <div
      {...rest}
      className={className === undefined ? "pb-event-log" : `pb-event-log ${className}`}
      data-empty={shown.length === 0 ? "" : undefined}
    >
      <div className="pb-event-head">
        <p className="pb-event-count" id={countId}>
          {words.count(shown.length, entries.length)}
        </p>
        {(filters !== undefined || onSeverityChange !== undefined || onSubjectChange !== undefined) && (
          <div className="pb-event-filters">
            {filters}
            {onSeverityChange !== undefined && (
              <Select
                className="pb-event-filter"
                aria-label={words.severityFilter}
                value={severity}
                onChange={(event) => {
                  onSeverityChange(event.target.value);
                }}
              >
                <option value="">{words.allSeverities}</option>
                {severities.map((each) => (
                  <option key={each} value={each}>
                    {words.severity(each)}
                  </option>
                ))}
              </Select>
            )}
            {onSubjectChange !== undefined && (
              <Select
                className="pb-event-filter"
                aria-label={words.subjectFilter}
                value={subject}
                onChange={(event) => {
                  onSubjectChange(event.target.value);
                }}
              >
                <option value="">{words.allSubjects}</option>
                {subjects.map((each) => (
                  <option key={each} value={each}>
                    {each}
                  </option>
                ))}
              </Select>
            )}
          </div>
        )}
      </div>
      {shown.length === 0 && <p className="pb-event-none">{entries.length === 0 ? words.empty : words.noMatch}</p>}
      {maxBlockSize === undefined ? (
        body
      ) : (
        <EventScroll maxBlockSize={maxBlockSize} label={words.list}>
          {body}
        </EventScroll>
      )}
    </div>
  );
}
