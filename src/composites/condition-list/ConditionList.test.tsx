// ConditionList: active conditions first, then settled, each group latest first; each row's mark (the severity's icon
// while active, a check once settled), its state word for screen readers, sentence, code, subject, count and last
// time; subjects as EntityLinks; the app's time format; the empty line; its words through labels; and its
// stylesheet's rules.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { type Condition, ConditionList, conditionOrder, defaultConditionListLabels } from "./ConditionList";
import css from "./ConditionList.css?raw";

const NOW = Date.UTC(2026, 10, 29, 15, 0, 0);

const conditions: Condition[] = [
  { id: "a", active: false, count: 3, last: NOW - 3_600_000, message: "the input was late", subject: "first" },
  { id: "b", active: true, count: 1, last: NOW - 60_000, message: "the output is full", code: "E4", severity: "error" },
  { id: "c", active: false, count: 1, last: NOW - 60_000, message: "a setting was refused" },
  { id: "d", active: true, count: 12, last: NOW - 5_000, message: "falling behind", subject: "second" },
];

function rows(): HTMLElement[] {
  return within(screen.getByRole("list", { name: "Conditions" })).getAllByRole("listitem");
}

describe("conditionOrder", () => {
  it("puts active conditions first, then settled, each latest first", () => {
    expect(conditionOrder(conditions).map((condition) => condition.id)).toEqual(["d", "b", "c", "a"]);
  });
});

describe("ConditionList", () => {
  it("draws each condition's state, sentence, code, subject, count and last time", () => {
    render(<ConditionList conditions={conditions} now={NOW} locale="en" />);
    expect(rows().map((row) => row.textContent)).toEqual([
      "Active: falling behindsecond12 timeslast 5 sec. ago",
      "Active: the output is fullE4oncelast 1 min. ago",
      "Settled: a setting was refusedoncelast 1 min. ago",
      "Settled: the input was latefirst3 timeslast 1 hr. ago",
    ]);
    const [behind, full, refused] = rows();
    expect(behind).toHaveAttribute("data-state", "active");
    expect(behind).toHaveAttribute("data-severity", "warning");
    expect(behind?.querySelector(".pb-condition-mark svg")).toHaveClass("pb-warning-glyph");
    expect(full?.querySelector(".pb-condition-mark svg")).toHaveClass("pb-error-glyph");
    expect(full?.querySelector("code")).toHaveTextContent("E4");
    expect(refused).toHaveAttribute("data-state", "settled");
    expect(refused?.querySelector(".pb-condition-mark svg")).toHaveClass("pb-check-circle-glyph");
    expect(refused?.querySelector(".pb-condition-mark")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws each subject as an EntityLink when the app takes its press", async () => {
    const onSubject = vi.fn();
    render(<ConditionList conditions={conditions} now={NOW} onSubject={onSubject} />);
    await userEvent.click(screen.getByRole("button", { name: "first" }));
    expect(onSubject).toHaveBeenCalledWith("first", conditions[0]);
  });

  it("draws the times in the app's format when given", () => {
    render(<ConditionList conditions={conditions} formatTime={(time) => time.toISOString().slice(11, 16)} />);
    expect(rows()[0]?.querySelector(".pb-condition-last")).toHaveTextContent("last 14:59");
  });

  it("says when there are none", () => {
    render(<ConditionList conditions={[]} className="mine" />);
    expect(screen.getByText("No conditions").parentElement).toHaveClass("pb-condition-list", "mine");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("takes its words through labels", () => {
    render(
      <ConditionList
        conditions={conditions.slice(0, 1)}
        now={NOW}
        labels={{ list: "Zustände", settled: "Erledigt", count: (n) => `${String(n)}×`, last: "zuletzt" }}
      />,
    );
    const row = within(screen.getByRole("list", { name: "Zustände" })).getByRole("listitem");
    expect(row).toHaveTextContent(/^Erledigt: the input was latefirst3×zuletzt/);
    expect(defaultConditionListLabels.count(1)).toBe("once");
  });

  it("mutes settled rows, hides the state word from sight, and keeps the marks under forced colours", () => {
    expect(css).toMatch(/\[data-state="settled"\] \{\s*color: var\(--pb-muted\);/);
    expect(css).toMatch(/\.pb-condition-state \{[^}]*clip-path: inset\(50%\);/);
    expect(css).toMatch(/@media \(forced-colors: active\)[^@]*CanvasText/);
  });
});
