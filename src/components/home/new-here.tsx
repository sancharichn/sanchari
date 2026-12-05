import Link from "next/link";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { JOIN_STEPS } from "@/lib/joining";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/site";
import s from "./home.module.css";

const VALUES = ["With nature: we leave every place clean", "Volunteers, at cost: no fees, no profit", "Sober and safe: no alcohol, no politics"];

/** The home page's closing card for newcomers: how joining works, what we stand for, where to say hello. */
export function NewHere({ whatsappUrl }: { whatsappUrl: string | null }) {
  return (
    <section id="join" className={s.newHere} aria-labelledby="join-heading">
      <p className={s.kicker}>How to join</p>
      <h2 id="join-heading">New here? Start with a meetup.</h2>
      <p className={s.newHereLede}>
        Everyone starts at a meetup, then goes further step by step. It keeps every trip safe and helps the group get
        to know each other.
      </p>
      <ol className={s.steps}>
        {JOIN_STEPS.map((step, i) => (
          <li key={step.title}>
            <span aria-hidden="true">{i + 1}</span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <ul className={s.values} aria-label="How we travel">
        {VALUES.map((value) => (
          <li key={value}>{value}</li>
        ))}
      </ul>
      <div className={s.newHereActions}>
        {whatsappUrl ? <WhatsAppButton href={whatsappUrl} /> : null}
        <Link href="/faq" className={s.railLink}>
          About &amp; FAQ
        </Link>
        <Link href="/faq#guidelines" className={s.railLink}>
          Guidelines
        </Link>
        <a href={INSTAGRAM_URL} className={s.railLink} target="_blank" rel="noopener noreferrer">
          Instagram @{INSTAGRAM_HANDLE}
        </a>
      </div>
    </section>
  );
}
