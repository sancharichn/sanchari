"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, UserPlus, Users, X } from "lucide-react";
import { addFamilyFromCalendar } from "@/actions/calendar-days";
import { FAMILY_RELATIONSHIPS } from "@/lib/family";
import { Button } from "@/components/ui/button";
import { CALENDAR_YEAR, MONTH_NAMES } from "@/lib/calendar-2027";
import {
  MAX_LABEL,
  MAX_PER_MONTH,
  SPECIAL_DAY_KINDS,
  birthdayName,
  cleanSpecialDays,
  mergeSpecialDays,
  commonDays,
  markFor,
  specialDayLong,
  type SpecialDay,
  type SpecialDayKind,
} from "@/lib/special-days";

export type SaveState = "account" | "device" | "saving" | "error";

/** Add, see and remove your own days: birthdays, anniversaries and anything else worth remembering. */
export function SpecialDaysEditor({
  days,
  profileDays = [],
  onProfileDays,
  onChange,
  saveState,
  signedIn = false,
  onProfilePage = false,
}: {
  days: SpecialDay[];
  /** Birthdays from the profile: shown, not edited here. */
  profileDays?: SpecialDay[];
  onProfileDays?: (days: SpecialDay[]) => void;
  onChange: (days: SpecialDay[]) => void;
  saveState: SaveState;
  signedIn?: boolean;
  onProfilePage?: boolean;
}) {
  const [date, setDate] = useState("");
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<SpecialDayKind>("birthday");
  const [own, setOwn] = useState(false);
  const [message, setMessage] = useState("");
  /** A birthday just added for someone who isn't in the member's family list yet. */
  const [ask, setAsk] = useState<{ id: string; name: string; month: number; day: number } | null>(null);
  const [relationship, setRelationship] = useState("");
  const [saving, setSaving] = useState(false);

  async function addToFamily() {
    if (!ask || !relationship) return;
    setSaving(true);
    try {
      const result = await addFamilyFromCalendar({ name: ask.name, relationship, month: ask.month, day: ask.day });
      setMessage(result.message);
      if (result.ok) {
        onProfileDays?.(result.profileDays);
        // The birthday now comes from the profile; drop the hand-typed copy.
        onChange(days.filter((d) => d.id !== ask.id));
        setAsk(null);
        setRelationship("");
      }
    } catch {
      setMessage("Couldn't add them just now. Try again in a moment.");
    } finally {
      setSaving(false);
    }
  }

  function add(entry: Omit<SpecialDay, "id">) {
    if (days.filter((d) => d.month === entry.month).length >= MAX_PER_MONTH) {
      setMessage(`${MONTH_NAMES[entry.month]} already has ${MAX_PER_MONTH} of your days, the most a month page can show.`);
      return false;
    }
    const id = `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const next = cleanSpecialDays([...days, { ...entry, id }]);
    if (next.length === days.length || mergeSpecialDays(profileDays, next).length === mergeSpecialDays(profileDays, days).length) {
      setMessage("That day is already on your list.");
      return false;
    }
    onChange(next);
    setMessage(`Added ${entry.label}, ${entry.day} ${MONTH_NAMES[entry.month]}.`);
    const name = entry.kind === "birthday" ? birthdayName(entry.label) : null;
    setAsk(signedIn && name ? { id, name, month: entry.month, day: entry.day } : null);
    return true;
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const [, m, d] = date.split("-").map(Number);
    if (!m || !d || !label.trim()) {
      setMessage("Choose a date and give the day a name.");
      return;
    }
    if (add({ month: m - 1, day: d, label: label.trim(), kind, ...(kind === "anniversary" && own ? { own: true } : {}) })) {
      setLabel("");
      setOwn(false);
    }
  }

  const common = commonDays().filter((c) => !days.some((d) => d.label === c.label));
  const shown = mergeSpecialDays(profileDays, days);
  const byMonth = MONTH_NAMES.map((name, m) => ({ name, items: shown.filter((d) => d.month === m) })).filter((g) => g.items.length);

  return (
    <section aria-labelledby="special-days-heading" className="rounded-panel border border-ridge bg-basalt/60 p-5 sm:p-6">
      <h2 id="special-days-heading" className="stretch-semiwide text-xl font-bold text-mist">
        Your special days
      </h2>
      <p className="mt-1 text-sm text-lichen">
        Birthdays, anniversaries, Father&apos;s Day: add the days you want to remember. They appear on their month and on
        the last page of your calendar, up to {MAX_PER_MONTH} a month.
        {signedIn ? " We email you a reminder the day before each one." : ""}
      </p>
      {profileDays.length ? (
        <p className="mt-2 flex items-start gap-2 text-sm text-lichen">
          <Users className="mt-0.5 size-4 shrink-0 text-signal" aria-hidden="true" />
          <span>
            Birthdays from your family details are added for you.{" "}
            {onProfilePage ? (
              "Change them in Your details below."
            ) : (
              <Link href="/profile#details-heading" className="text-mist underline underline-offset-4">
                Change them on your profile
              </Link>
            )}
          </span>
        </p>
      ) : null}

      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-[auto_1fr_auto_auto] sm:items-end">
        <label className="grid gap-1 text-sm font-semibold text-mist">
          Date
          <input
            type="date"
            required
            min={`${CALENDAR_YEAR}-01-01`}
            max={`${CALENDAR_YEAR}-12-31`}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 rounded-lg border border-ridge bg-night px-3 text-mist [color-scheme:dark]"
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold text-mist">
          What is it?
          <input
            type="text"
            required
            maxLength={MAX_LABEL}
            placeholder="e.g. Ammu's birthday"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="h-11 rounded-lg border border-ridge bg-night px-3 text-mist placeholder:text-lichen/70"
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold text-mist">
          Kind
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as SpecialDayKind)}
            className="h-11 rounded-lg border border-ridge bg-night px-3 text-mist"
          >
            {SPECIAL_DAY_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.mark} {k.label}
              </option>
            ))}
          </select>
        </label>
        {kind === "anniversary" && signedIn ? (
          <label className="flex items-start gap-2 text-sm text-mist sm:col-span-4">
            <input type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)} className="mt-1 size-4 accent-[#E6D65C]" />
            <span>It&apos;s my own anniversary: Sanchari can send us a greeting on the day</span>
          </label>
        ) : null}
        <Button type="submit" size="lg" className={kind === "anniversary" && signedIn ? "sm:col-start-4" : undefined}>
          <Plus className="size-5" aria-hidden="true" />
          Add
        </Button>
      </form>

      {common.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-lichen">Quick add:</span>
          {common.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => add(c)}
              className="rounded-full border border-ridge px-3 py-1 text-mist hover:border-signal/60 hover:text-signal"
            >
              {c.label} · {specialDayLong({ ...c, id: "" })}
            </button>
          ))}
        </div>
      ) : null}

      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-lichen">
        {message}
      </p>

      {ask ? (
        <div className="mt-2 rounded-xl border border-signal/40 bg-signal/5 p-4">
          <p className="flex items-center gap-2 font-semibold text-mist">
            <UserPlus className="size-4 text-signal" aria-hidden="true" />
            Is {ask.name} family? Add them to your profile
          </p>
          <p className="mt-1 text-sm text-lichen">
            Their birthday stays on every calendar you make, and you can add them to a trip registration in one tap.
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-sm font-semibold text-mist">
              {ask.name} is my
              <select value={relationship} onChange={(e) => setRelationship(e.target.value)} className="h-10 rounded-lg border border-ridge bg-night px-3 text-mist">
                <option value="">Choose…</option>
                {FAMILY_RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <Button type="button" size="sm" disabled={!relationship || saving} onClick={() => void addToFamily()}>
              {saving ? "Adding…" : "Add to my family"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAsk(null)}>
              Not now
            </Button>
          </div>
        </div>
      ) : null}

      {byMonth.length ? (
        <ul className="mt-2 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {byMonth.map((group) => (
            <li key={group.name}>
              <p className="text-xs font-bold uppercase tracking-wider text-signal">{group.name}</p>
              <ul className="mt-1 grid gap-1">
                {group.items.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 rounded-lg border border-ridge px-3 py-1.5 text-sm">
                    <span className="min-w-0 truncate text-mist">
                      <span aria-hidden="true">{markFor(d.kind)} </span>
                      <b className="font-semibold">{d.day}</b> · {d.label}
                      {d.own ? <span className="ml-1 text-xs text-signal">· yours</span> : null}
                    </span>
                    {d.source === "profile" ? (
                      <span className="shrink-0 rounded-full border border-ridge px-2 py-0.5 text-[11px] text-lichen" title="From your family details">
                        Profile
                      </span>
                    ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onChange(days.filter((x) => x.id !== d.id));
                        setMessage(`Removed ${d.label}.`);
                      }}
                      aria-label={`Remove ${d.label}, ${d.day} ${group.name}`}
                      className="grid size-7 shrink-0 place-items-center rounded-full text-lichen hover:bg-white/10 hover:text-mist"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="mt-4 text-xs text-lichen">
        {saveState === "account"
          ? "Saved to your account, so they're here on any phone and for next year's calendar."
          : saveState === "saving"
            ? "Saving…"
            : saveState === "error"
              ? "Couldn't save just now; your days are kept on this device. Try again in a moment."
              : (
                  <>
                    Saved on this device only.{" "}
                    <Link href="/signin?callbackUrl=%2Fcalendar" className="text-mist underline underline-offset-4">
                      Sign in
                    </Link>{" "}
                    to keep them on any phone and for next year.
                  </>
                )}
      </p>
    </section>
  );
}
