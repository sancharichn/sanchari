import { CakeSlice, MessageCircleHeart } from "lucide-react";
import { BirthdayDashboard } from "@/components/admin/birthday-dashboard";
import { getBirthdayContacts } from "@/lib/birthday-admin";
import { birthdayDateLabel, birthdaySchedule, birthdayTimingLabel } from "@/lib/birthday-schedule";
import { BirthdayTestSend } from "@/components/admin/birthday-test-send";
import { Heart, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";

function waNumber(value: string | null) {
  const digits = value?.replace(/\D/g, "") ?? "";
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

export default async function BirthdaysPage() {
  const contacts = await getBirthdayContacts();
  const scheduled = contacts.map((contact) => { const schedule = birthdaySchedule(contact.month, contact.day); return { ...contact, daysUntil: schedule.daysUntil, window: schedule.window, timing: birthdayTimingLabel(schedule.daysUntil), dateLabel: birthdayDateLabel(contact.month, contact.day) }; }).sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name));
  const upcoming = scheduled.filter((contact) => contact.window !== "LATER");
  // Members' own days from their calendars (anniversaries they marked as theirs). Family days stay private.
  const ownDays = await prisma.calendarSpecialDay.findMany({ where: { own: true, user: { deletedAt: null } }, select: { id: true, month: true, day: true, label: true, user: { select: { name: true, email: true, phone: true, whatsappNumber: true, whatsappOptIn: true } } } });
  const anniversaries = ownDays
    .map((d) => { const schedule = birthdaySchedule(d.month + 1, d.day); return { ...d, daysUntil: schedule.daysUntil, timing: birthdayTimingLabel(schedule.daysUntil), dateLabel: birthdayDateLabel(d.month + 1, d.day), window: schedule.window }; })
    .filter((d) => d.window !== "LATER")
    .sort((a, b) => a.daysUntil - b.daysUntil);
  return <main className="container py-10 sm:py-12"><section className="relative overflow-hidden rounded-[2rem] border border-ridge bg-gradient-to-br from-basalt via-basalt to-emerald-950/70 p-6 sm:p-9"><div className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full bg-signal/15 blur-3xl" /><div className="pointer-events-none absolute -bottom-24 left-1/4 h-44 w-80 rotate-12 rounded-full bg-emerald-400/10 blur-3xl" /><div className="relative grid items-end gap-7 lg:grid-cols-[1fr_auto]"><div className="max-w-3xl"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-signal"><CakeSlice className="size-4" aria-hidden="true" /> Private organiser workspace</p><h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Birthday moments</h1><p className="mt-4 max-w-2xl text-base leading-7 text-lichen">See who to celebrate today, this week and through the coming month. Prepare a warm, personal WhatsApp wish without losing track of family birthdays.</p></div><div className="rounded-2xl border border-signal/25 bg-night/50 p-4 text-sm text-lichen backdrop-blur"><MessageCircleHeart className="mb-3 size-6 text-signal" aria-hidden="true" /><strong className="block text-mist">Human review before sending</strong>Each button opens WhatsApp with the message ready. The organiser presses Send.</div></div></section>
    {contacts.length ? <div className="mt-8"><BirthdayDashboard contacts={upcoming} totalContacts={contacts.length} /></div> : <div className="mt-8 rounded-3xl border border-ridge p-8 text-lichen">No birthdays have been added yet. Members can add theirs from Profile.</div>}
    <section aria-labelledby="anniversaries-heading" className="mt-10">
      <p className="text-xs font-bold uppercase tracking-[.15em] text-signal">Next 31 days</p>
      <h2 id="anniversaries-heading" className="mt-1 flex items-center gap-2 text-2xl font-black"><Heart className="size-6 text-signal" aria-hidden="true" />Members&apos; own days</h2>
      <p className="mt-2 max-w-3xl text-sm text-lichen">Anniversaries members marked as their own on their calendar. Sanchari emails them a greeting on the day by itself; add a personal WhatsApp wish if you like.</p>
      {anniversaries.length ? <ul className="mt-4 grid gap-3 lg:grid-cols-2">{anniversaries.map((d) => { const name = d.user.name ?? d.user.email; const number = d.user.whatsappOptIn ? waNumber(d.user.whatsappNumber ?? d.user.phone) : null; const wish = `Happy ${d.label.toLowerCase().includes("anniversary") ? "anniversary" : d.label}, ${name.split(" ")[0]}! 🌿 Wishing you both many more journeys together.\n\nWith warm wishes,\nSanchari Chennai · Travel with Nature`; return <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-ridge bg-basalt p-4"><div><p className="font-bold text-mist">{name}</p><p className="text-sm text-lichen">{d.label} · {d.dateLabel}</p></div><div className="flex items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-bold ${d.daysUntil <= 1 ? "bg-signal text-night" : "border border-ridge text-signal"}`}>{d.timing}</span>{number ? <a href={`https://wa.me/${number}?text=${encodeURIComponent(wish)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#25D366] px-3 text-sm font-bold text-[#071d10]"><MessageCircle className="size-4" aria-hidden="true" />Wish</a> : null}</div></li>; })}</ul> : <p className="mt-4 rounded-panel border border-dashed border-ridge p-6 text-center text-sm text-lichen">No members&apos; own days in the next month.</p>}
    </section>
    <details className="mt-8 max-w-3xl rounded-panel border border-ridge bg-basalt/45 p-5"><summary className="cursor-pointer font-bold text-mist">Email delivery test</summary><div className="mt-4"><BirthdayTestSend /></div></details>
  </main>;
}
