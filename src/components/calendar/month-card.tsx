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
import "@fontsource/caveat/600.css";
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

  const code = MONTH_NAMES[month].slice(0, 3).toUpperCase();
  const tripDay = Array.from({ length: days }, (_, i) => i + 1).find((d) => iso({ y, m: month, d }) in TRIP_DAYS_2027);

  return (
    <div
      ref={ref}
      className={cx(s.page, layout === "desk" && s.desk, layout === "wall" && s.wall, layout === "phone" && s.phone)}
      role="img"
      aria-label={`${MONTH_NAMES[month]} ${y} calendar`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.photo} src={photo} alt="" crossOrigin="anonymous" />
      <span className={s.scrim} />
      {showLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={s.logo} src="/calendar/logo-cream.svg" alt="Sanchari Chennai" />
      ) : null}

      {/* A passport stamp: the trip date in trip months, otherwise the month itself. */}
      <span className={s.stamp} aria-hidden="true">
        <span className={s.stampRing}>{tripDay ? "Sanchari · day trip" : "Sanchari Chennai"}</span>
        <b>
          {tripDay ? `${tripDay} ` : ""}
          {code}
        </b>
        <span className={s.stampRing}>{tripDay ? String(y) : `${y} · travel with nature`}</span>
      </span>

      <div className={s.glass}>
        {/* The month as a boarding pass: Chennai → the month, gate = month number. */}
        <div className={s.pass}>
          <span className={s.route}>
            <b>MAA</b>
            <small>Chennai</small>
          </span>
          <span className={s.plane} aria-hidden="true">
            ✈
          </span>
          <span className={s.route}>
            <b>{code}</b>
            <small>
              {MONTH_NAMES[month]} {y}
            </small>
          </span>
          <span className={s.gate}>
            <small>Gate</small>
            <b>{String(month + 1).padStart(2, "0")}</b>
          </span>
        </div>
        <p className={cx(s.mlSpan, s.ml)}>{malayalamSpan(month)}</p>
        <div className={s.grid}>
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={cx(s.dow, i === 0 && s.dowSun)}>
              {w.slice(0, 2)}
            </div>
          ))}
          {cells}
        </div>

        {/* Holidays and your days, written like a travel diary. */}
        <div className={cx(s.diary, rows.length > 9 && s.dense, rows.length > 13 && s.denser, rows.length > 8 && s.twoCol)}>
          {rows.length === 0 ? <p className={s.quiet}>No public holidays this month. Weekends are for the hills.</p> : null}
          {rows.map((r) =>
            r.kind === "holiday" ? (
              <p key={`h${r.day}`} className={cx(s.line, r.trip && s.lineTrip)}>
                <b className={s.when}>{r.when}</b>
                <span>
                  {r.names.join(" · ")}
                  {r.trip ? <em className={s.tag}>Sanchari trip</em> : null}
                  {r.longWeekend ? (
                    <em className={s.tag}>
                      {r.longWeekend.days}-day weekend · {r.longWeekend.label}
                    </em>
                  ) : null}
                </span>
              </p>
            ) : r.kind === "mine" ? (
              <p key={`y${r.entry.id}`} className={cx(s.line, s.lineMine)}>
                <b className={s.when}>{r.when}</b>
                <span>
                  {markFor(r.entry.kind)} {r.entry.label}
                </span>
              </p>
            ) : r.kind === "kerala" ? (
              <p key={`k${r.day}`} className={cx(s.line, s.lineKerala)}>
                <b className={s.when}>{r.when}</b>
                <span>
                  <span className={cx(s.ml, r.major && s.majorName)}>{r.names.join(" · ")}</span>
                  <em className={s.tag}>Kerala</em>
                </span>
              </p>
            ) : (
              <p key={`b${r.day}`} className={cx(s.line, s.lineLeave)}>
                <b className={s.when}>{r.when}</b>
                <span>
                  Take a day off: {r.days} days free <em className={s.tag}>{r.label}</em>
                </span>
              </p>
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
