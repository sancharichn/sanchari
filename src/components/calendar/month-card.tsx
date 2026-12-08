import { forwardRef } from "react";
import {
  CALENDAR_YEAR,
  HOLIDAYS_2027,
  MONTH_NAMES,
  TRIP_DAYS_2027,
  WEEKDAYS,
  between,
  daysInMonth,
  iso,
  longWeekends,
  monthRows,
  oneDayBridges,
  sameDay,
  weekday,
  type Day,
} from "@/lib/calendar-2027";
import { KERALA_HOLIDAYS_2027, keralaRows, malayalamDay, malayalamSpan } from "@/lib/malayalam-2027";
import { markFor, specialDayWhen, type SpecialDay } from "@/lib/special-days";
import "@fontsource-variable/noto-sans-malayalam";
import s from "./month-card.module.css";

const runs = longWeekends();
const bridges = oneDayBridges();
const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");

type MonthCardProps = {
  month: number;
  photo: string;
  /** Your own days in this month (birthdays, anniversaries…), marked on the grid and listed. */
  specialDays?: SpecialDay[];
  /** The Sanchari logo at the top of the photo; people can leave it off their own calendar. */
  showLogo?: boolean;
  /** phone: 360 × 780 wallpaper; desk: 9 × 6 in landscape (648 × 432 pt); wall: A4 portrait (595 × 842 pt). */
  layout?: CalendarLayout;
};

export type CalendarLayout = "phone" | "desk" | "wall";

/** One month of the Sanchari 2027 calendar, drawn at phone size (360 × 780). */
export const MonthCard = forwardRef<HTMLDivElement, MonthCardProps>(function MonthCard(
  { month, photo, specialDays = [], showLogo = true, layout = "phone" },
  ref,
) {
  const y = CALENDAR_YEAR;
  const first = weekday({ y, m: month, d: 1 });
  const days = daysInMonth(y, month);
  const rows = [
    ...monthRows(y, month),
    ...keralaRows(month),
    ...specialDays.map((d) => ({ kind: "mine" as const, day: d.day, when: specialDayWhen(d), entry: d })),
  ].sort((a, b) => a.day - b.day);
  const mine = new Set(specialDays.map((d) => d.day));

  const cells = [];
  for (let i = 0; i < first; i++) cells.push(<div key={`b${i}`} className={cx(s.cell, s.blank)} />);
  for (let d = 1; d <= days; d++) {
    const x: Day = { y, m: month, d };
    const key = iso(x);
    const run = runs.find((r) => between(x, r.start, r.end));
    const bridge = !run ? bridges.find((b) => between(x, b.start, b.end)) : undefined;
    const span = run ?? bridge;
    const wd = weekday(x);
    const kerala = KERALA_HOLIDAYS_2027[key];
    const ml = malayalamDay(x);
    cells.push(
      <div
        key={key}
        className={cx(
          s.cell,
          wd === 0 && s.sun,
          key in HOLIDAYS_2027 && s.hol,
          key in TRIP_DAYS_2027 && s.trip,
          bridges.some((b) => sameDay(b.leave, x)) && s.leave,
          kerala && !(key in HOLIDAYS_2027) && s.kerala,
          kerala?.major && s.major,
          mine.has(d) && s.mine,
        )}
      >
        {span ? (
          <span
            className={cx(
              s.band,
              bridge && s.bandBridge,
              (sameDay(x, span.start) || wd === 0 || d === 1) && s.bandStart,
              (sameDay(x, span.end) || wd === 6 || d === days) && s.bandEnd,
            )}
          />
        ) : null}
        <span className={s.n}>{d}</span>
        <span className={cx(s.mlDate, ml.monthStart && s.mlDateStart)}>{ml.date}</span>
        {mine.has(d) ? <span className={s.mineDot} /> : null}
      </div>,
    );
  }

  return (
    <div
      ref={ref}
      className={cx(s.phone, layout === "desk" && s.desk, layout === "wall" && s.wall)}
      role="img"
      aria-label={`${MONTH_NAMES[month]} ${y} calendar`}
    >
      <div className={s.photo}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.photoImg} src={photo} alt="" crossOrigin="anonymous" />
        {showLogo ? (
          <span className={s.brand}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/calendar/logo-cream.svg" alt="Sanchari Chennai" />
          </span>
        ) : null}
      </div>
      <div className={s.body}>
      <div className={s.head}>
        <span className={s.num}>{String(month + 1).padStart(2, "0")}</span>
        <span className={s.title}>
          <span className={s.month}>{MONTH_NAMES[month]}</span>
          <span className={s.year}>{y}</span>
          <span className={cx(s.mlSpan, s.ml)}>{malayalamSpan(month)}</span>
        </span>
      </div>
      <div className={s.grid}>
        {WEEKDAYS.map((w, i) => (
          <div key={w} className={cx(s.dow, i === 0 && s.dowSun)}>
            {w.slice(0, 2)}
          </div>
        ))}
        {cells}
      </div>
      <div className={s.list}>
        {rows.length === 0 ? (
          <p className={s.quiet}>No public holidays this month. Weekends are for the hills.</p>
        ) : null}
        {rows.map((r) =>
          r.kind === "holiday" ? (
            <div key={`h${r.day}`} className={s.item}>
              <span className={s.when}>{r.when}</span>
              <span>
                {r.trip ? <b className={cx(s.tag, s.tagTrip)}>Sanchari trip</b> : null}
                {r.names.join(" · ")}
                {r.longWeekend ? (
                  <b className={cx(s.tag, s.tagWeekend)}>
                    {r.longWeekend.days}-day weekend · {r.longWeekend.label}
                  </b>
                ) : null}
              </span>
            </div>
          ) : r.kind === "mine" ? (
            <div key={`y${r.entry.id}`} className={cx(s.item, s.mineItem)}>
              <span className={s.when}>{r.when}</span>
              <span>
                <b className={s.mineMark}>{markFor(r.entry.kind)}</b>
                {r.entry.label}
              </span>
            </div>
          ) : r.kind === "kerala" ? (
            <div key={`k${r.day}`} className={s.item}>
              <span className={s.when}>{r.when}</span>
              <span className={cx(s.ml, r.major && s.majorName)}>
                {r.names.join(" · ")}
                <b className={cx(s.tag, s.tagKerala)}>കേരളം</b>
              </span>
            </div>
          ) : (
            <div key={`b${r.day}`} className={s.item}>
              <span className={s.when}>{r.when}</span>
              <span>
                <b className={cx(s.tag, s.tagLeave)}>Take 1 day off</b>
                {r.days} days off · {r.label}
              </span>
            </div>
          ),
        )}
      </div>
      <div className={s.legend}>
        <span>
          <i className={cx(s.key, s.keyHol)} />
          Holiday
        </span>
        <span>
          <i className={cx(s.key, s.keyKerala)} />
          Kerala
        </span>
        <span>
          <i className={cx(s.key, s.keyTrip)} />
          Sanchari trip
        </span>
        <span>
          <i className={cx(s.key, s.keyWeekend)} />
          Long weekend
        </span>
        <span>
          <i className={cx(s.key, s.keyLeave)} />1 day off
        </span>
        {specialDays.length ? (
          <span>
            <i className={cx(s.key, s.keyMine)} />
            Your day
          </span>
        ) : null}
      </div>
      </div>
    </div>
  );
});
