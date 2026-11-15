import { formatDate } from "@/lib/format";
import { CHANNEL_OPTIONS, EASE_LABEL, WANT_OPTIONS } from "@/lib/site-survey";

type Response = {
  id: string;
  wants: string[];
  wantsOther: string | null;
  channels: string[];
  tripMustShow: string | null;
  problems: string | null;
  ease: number | null;
  updatedAt: Date;
  user: { name: string | null; email: string };
};

function Tally({ title, options, picks, total }: { title: string; options: readonly { id: string; label: string }[]; picks: string[][]; total: number }) {
  const rows = options
    .map((o) => ({ ...o, count: picks.filter((p) => p.includes(o.id)).length }))
    .sort((a, b) => b.count - a.count);
  return (
    <div className="rounded-panel border border-ridge bg-basalt p-5">
      <h3 className="font-bold text-mist">{title}</h3>
      <table className="mt-4 w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th>Answer</th>
            <th>People</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="py-1.5 pr-3 text-mist">
                {r.label}
                <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-night">
                  <div className="h-2 rounded-full bg-signal" style={{ width: `${total ? (r.count / total) * 100 : 0}%` }} />
                </div>
              </td>
              <td className="w-16 py-1.5 text-right tabular-nums text-lichen">{r.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Answers to "Help us test the new site", for organisers. */
export function SiteSurveyResults({ responses }: { responses: Response[] }) {
  const n = responses.length;
  const rated = responses.filter((r) => r.ease !== null);
  const ease = rated.length ? rated.reduce((s, r) => s + (r.ease ?? 0), 0) / rated.length : null;
  return (
    <section aria-labelledby="survey-heading" className="mt-16">
      <h2 id="survey-heading" className="stretch-semiwide text-xl font-bold">
        Help us test the new site
      </h2>
      <p className="measure mt-2 text-sm text-lichen">
        Answers from{" "}
        <a className="underline underline-offset-4 hover:text-signal" href="/help-us-test">
          /help-us-test
        </a>
        : {n === 1 ? "1 member" : `${n} members`} so far
        {ease !== null ? `, rating the site ${ease.toFixed(1)} out of 5 for ease` : ""}.
      </p>
      {n === 0 ? (
        <p className="mt-6 text-mist">No answers yet. Send the invite from Announcements.</p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <Tally title="What they want to do here" options={WANT_OPTIONS} picks={responses.map((r) => r.wants)} total={n} />
            <Tally title="Where to hear about new trips" options={CHANNEL_OPTIONS} picks={responses.map((r) => r.channels)} total={n} />
          </div>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {responses
              .filter((r) => r.wantsOther || r.tripMustShow || r.problems)
              .map((r) => (
                <li key={r.id} className="rounded-panel border border-ridge bg-basalt p-5 text-sm">
                  <p className="text-xs text-lichen">
                    {r.user.name ?? r.user.email}, {formatDate(r.updatedAt)}
                    {r.ease ? `, found it ${EASE_LABEL[r.ease].toLowerCase()}` : ""}
                  </p>
                  {r.wantsOther ? <p className="mt-3 text-mist"><span className="font-semibold">Also wants: </span>{r.wantsOther}</p> : null}
                  {r.tripMustShow ? <p className="mt-3 whitespace-pre-line text-mist"><span className="font-semibold">A trip must show: </span>{r.tripMustShow}</p> : null}
                  {r.problems ? <p className="mt-3 whitespace-pre-line text-mist"><span className="font-semibold">Problems: </span>{r.problems}</p> : null}
                </li>
              ))}
          </ul>
        </>
      )}
    </section>
  );
}
