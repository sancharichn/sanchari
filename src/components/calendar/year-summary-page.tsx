import { forwardRef } from "react";
import { CALENDAR_YEAR } from "@/lib/calendar-2027";
import type { SummarySection } from "@/lib/year-summary";
import type { CalendarLayout } from "./month-card";
import "@fontsource-variable/noto-sans-malayalam";
import s from "./year-summary-page.module.css";

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");

type Row = { kind: "heading"; title: string } | { kind: "item"; item: SummarySection["items"][number] };

/** Splits the lists into even columns; a heading never ends a column (it moves on with its first day). */
export function splitColumns(sections: SummarySection[], count: number): Row[][] {
  const rows: Row[] = sections
    .filter((section) => section.items.length)
    .flatMap((section) => [{ kind: "heading" as const, title: section.title }, ...section.items.map((item) => ({ kind: "item" as const, item }))]);
  const per = Math.ceil(rows.length / count);
  const columns: Row[][] = [[]];
  for (const row of rows) {
    let current = columns[columns.length - 1];
    if (current.length >= per && columns.length < count) {
      columns.push([]);
      current = columns[columns.length - 1];
    }
    current.push(row);
  }
  // Move a heading left at the bottom of a column to the top of the next one.
  for (let c = 0; c < columns.length - 1; c++) {
    const last = columns[c][columns[c].length - 1];
    if (last?.kind === "heading") columns[c + 1].unshift(columns[c].pop()!);
  }
  return columns;
}

/** A last page of the calendar: lists of days, in columns, at the same size as the month pages. */
export const YearSummaryPage = forwardRef<
  HTMLDivElement,
  { title: string; sections: SummarySection[]; layout?: CalendarLayout; showLogo?: boolean }
>(function YearSummaryPage({ title, sections, layout = "phone", showLogo = true }, ref) {
  // A short list prints bigger instead of leaving most of the page empty.
  const lines = sections.reduce((n, section) => n + section.items.length + 2, 0);
  const count = layout === "phone" ? 2 : 3;
  const columns = splitColumns(sections, count);
  return (
    <div ref={ref} className={cx(s.page, s[layout], lines <= 36 && s.roomy)} role="img" aria-label={`${title}, ${CALENDAR_YEAR}`}>
      <header className={s.head}>
        <span className={s.year}>{CALENDAR_YEAR}</span>
        <h2 className={s.title}>{title}</h2>
        {showLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/calendar/logo-lagoon.svg" alt="Sanchari Chennai" className={s.logo} />
        ) : null}
      </header>
      <div className={s.columns} style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {columns.map((column, c) => (
          <div key={c} className={s.column}>
            {column.map((row, i) =>
              row.kind === "heading" ? (
                <h3 key={i}>{row.title}</h3>
              ) : (
                <p key={i} className={s.row}>
                  <b>{row.item.when}</b>
                  <span>
                    {row.item.mark ? <span className={s.mark}>{row.item.mark} </span> : null}
                    {row.item.label}
                  </span>
                </p>
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
});
