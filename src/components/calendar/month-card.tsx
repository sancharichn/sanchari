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
import { KERALA_HOLIDAYS_2027, ML_STARS, keralaRows, malayalamDay, malayalamSpan } from "@/lib/malayalam-2027";
import "@fontsource-variable/noto-sans-malayalam";
import s from "./month-card.module.css";

const runs = longWeekends();
const bridges = oneDayBridges();
const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");

/** One month of the Sanchari 2027 calendar, drawn at phone size (360 × 780). */
export const MonthCard = forwardRef<HTMLDivElement, { month: number; photo: string }>(function MonthCard({ month, photo }, ref) {
  const y = CALENDAR_YEAR;
  const first = weekday({ y, m: month, d: 1 });
  const days = daysInMonth(y, month);
  const rows = [...monthRows(y, month), ...keralaRows(month)].sort((a, b) => a.day - b.day);

  const cells = [];
  for (let i = 0; i < first; i++) cells.push(<div key={`b${i}`} className={s.cell} />);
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
        <span className={cx(s.mlDate, ml.monthStart && s.mlDateStart)}>{ml.date}</span>
        <span className={s.n}>{d}</span>
        <span className={cx(s.star, s.ml)}>{ML_STARS[ml.star]}</span>
      </div>,
    );
  }

  return (
    <div ref={ref} className={s.phone} role="img" aria-label={`${MONTH_NAMES[month]} ${y} calendar`}>
      <div className={s.photo}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.photoImg} src={photo} alt="" crossOrigin="anonymous" />
        <span className={s.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/calendar/logo-cream.svg" alt="Sanchari Chennai" />
        </span>
      </div>
      <div className={s.head}>
        <span className={s.month}>{MONTH_NAMES[month]}</span>
        <span className={s.year}>{y}</span>
        <span className={cx(s.mlSpan, s.ml)}>{malayalamSpan(month)}</span>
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
        {rows.length === 0 ? <p className={s.quiet}>No public holidays this month. Weekends are for the hills.</p> : null}
        {rows.map((r) =>
          r.kind === "holiday" ? (
            <div key={`h${r.day}`} className={s.item}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/calendar/mark-lagoon.svg" alt="" />
              <span className={s.when}>{r.when}</span>
              <span>
                {r.trip ? <span className={cx(s.pill, s.pillTrip)}>Sanchari trip</span> : null}
                {r.names.join(" · ")}
                {r.longWeekend ? <span className={cx(s.pill, s.pillWeekend)}>{r.longWeekend.days}-day weekend</span> : null}
                {r.trip ? <span className={s.sub}>One-day trip with the group</span> : null}
                {r.longWeekend ? <span className={s.sub}>{r.longWeekend.label}</span> : null}
              </span>
            </div>
          ) : r.kind === "kerala" ? (
            <div key={`k${r.day}`} className={s.item}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/calendar/mark-lagoon.svg" alt="" />
              <span className={s.when}>{r.when}</span>
              <span className={cx(s.ml, s.mlName, r.major && s.majorName)}>
                {r.names.join(" · ")}
                <span className={cx(s.pill, s.pillKerala)}>കേരളം</span>
              </span>
            </div>
          ) : (
            <div key={`b${r.day}`} className={s.item}>
              <span className={s.leaveIcon}>+1</span>
              <span className={s.when}>{r.when}</span>
              <span>
                <span className={cx(s.pill, s.pillLeave)}>Take 1 day off</span>
                {r.days} days off
                <span className={s.sub}>{r.label}</span>
              </span>
            </div>
          ),
        )}
      </div>
      <div className={s.legend}>
        <span>
          <i className={cx(s.dot, s.dotHol)} />
          Holiday
        </span>
        <span>
          <i className={cx(s.dot, s.dotKerala)} />
          Kerala
        </span>
        <span>
          <i className={cx(s.dot, s.dotTrip)} />
          Sanchari trip
        </span>
        <span>
          <i className={cx(s.dot, s.dotWeekend)} />
          Long weekend
        </span>
        <span>
          <i className={cx(s.dot, s.dotLeave)} />1 day off
        </span>
      </div>
      <div className={s.foot}>Sanchari Chennai · Travel with nature</div>
    </div>
  );
});
