"use client";

import { useState } from "react";
import { Mail, Send } from "lucide-react";
import { sendAnnouncement, sendAnnouncementTest } from "@/actions/announcements";
import { FormMessage, useActionRunner } from "@/components/forms/use-action-runner";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/form";
import { ANNOUNCEMENT_LINKS, ANNOUNCEMENT_TEMPLATES, BUTTON_LABEL, type TemplateKey } from "@/lib/announcements";

function newCampaignId() {
  return crypto.randomUUID();
}

/** Write a news email, send yourself a test, then send it to every member in batches. */
type Resume = { id: string; subject: string; body: string; linkPath: string; remaining: number };

export function AnnouncementComposer({
  audience,
  adminEmail,
  resume,
}: {
  audience: number;
  adminEmail: string | null;
  resume?: Resume | null;
}) {
  const [template, setTemplate] = useState<TemplateKey>(resume ? "blank" : "test");
  const [subject, setSubject] = useState<string>(resume?.subject ?? ANNOUNCEMENT_TEMPLATES.test.subject);
  const [body, setBody] = useState<string>(resume?.body ?? ANNOUNCEMENT_TEMPLATES.test.body);
  const [linkPath, setLinkPath] = useState<string>(resume?.linkPath ?? ANNOUNCEMENT_TEMPLATES.test.linkPath);
  const [campaignId, setCampaignId] = useState(() => resume?.id ?? newCampaignId());
  const [testedVersion, setTestedVersion] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(resume ? resume.remaining : null);
  const test = useActionRunner();
  const send = useActionRunner();

  const version = `${subject}\u0000${body}\u0000${linkPath}`;
  const started = remaining !== null;
  const tested = testedVersion === version;
  const input = { campaignId, subject, body, linkPath };

  function choose(key: TemplateKey) {
    const t = ANNOUNCEMENT_TEMPLATES[key];
    setTemplate(key);
    setSubject(t.subject);
    setBody(t.body);
    setLinkPath(t.linkPath);
    setConfirmed(false);
  }

  function startOver() {
    setCampaignId(newCampaignId());
    setRemaining(null);
    setConfirmed(false);
    setTestedVersion(null);
    send.setResult(null);
    choose("blank");
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_1fr]">
      <section aria-labelledby="compose-heading" className="rounded-panel border border-ridge bg-basalt p-6">
        <h2 id="compose-heading" className="text-xl font-bold">
          Write the email
        </h2>
        <fieldset disabled={started} className="mt-5 grid gap-5 disabled:opacity-70">
          <Field label="Start from" htmlFor="an-template">
            <NativeSelect id="an-template" value={template} onChange={(e) => choose(e.target.value as TemplateKey)}>
              {Object.entries(ANNOUNCEMENT_TEMPLATES).map(([key, t]) => (
                <option key={key} value={key}>
                  {t.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Subject" htmlFor="an-subject" error={test.fieldErrors.subject ?? send.fieldErrors.subject}>
            <Input id="an-subject" maxLength={140} value={subject} onChange={(e) => setSubject(e.target.value)} />
          </Field>
          <Field
            label="Message"
            htmlFor="an-body"
            hint="Plain text. Line breaks are kept."
            error={test.fieldErrors.body ?? send.fieldErrors.body}
          >
            <Textarea id="an-body" rows={11} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} />
          </Field>
          <Field label="Button links to" htmlFor="an-link">
            <NativeSelect id="an-link" value={linkPath} onChange={(e) => setLinkPath(e.target.value)}>
              {ANNOUNCEMENT_LINKS.map((l) => (
                <option key={l.path} value={l.path}>
                  {l.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </fieldset>
        {started ? (
          <p className="mt-4 text-sm text-lichen">
            This email has started going out
            {remaining ? `; about ${remaining} member${remaining === 1 ? " is" : "s are"} still waiting` : ""}, so it
            can&apos;t be edited.
          </p>
        ) : null}
      </section>

      <div className="grid content-start gap-6">
        <section aria-labelledby="preview-heading" className="overflow-hidden rounded-panel border border-ridge">
          <h2 id="preview-heading" className="sr-only">
            Preview
          </h2>
          <div className="bg-[#102820] p-6 text-[#f6f4ed]">
            <p className="text-xs tracking-[3px] text-[#e6d65c]">SANCHARI CHENNAI · TRAVEL WITH NATURE</p>
            <p className="mt-5 text-2xl font-bold text-[#e6d65c]">{subject || "Subject"}</p>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#dbe9d7]">{body || "Your message"}</p>
            {linkPath ? (
              <span className="mt-5 inline-block rounded-md bg-[#e6d65c] px-4 py-2.5 text-sm font-bold text-[#0a0a0a]">
                {BUTTON_LABEL[linkPath]}
              </span>
            ) : null}
            <p className="mt-6 border-t border-[#3d5b4f] pt-4 text-xs text-[#b8c8c2]">
              Every email ends with a <span className="text-[#e6d65c] underline">Stop news emails</span> link for that
              member.
            </p>
          </div>
        </section>

        <section aria-labelledby="send-heading" className="rounded-panel border border-ridge bg-basalt p-6">
          <h2 id="send-heading" className="text-xl font-bold">
            Send it
          </h2>
          <ol className="mt-4 grid gap-5">
            <li>
              <p className="font-semibold text-mist">1. Send yourself a test</p>
              <p className="mt-1 text-sm text-lichen">Goes only to {adminEmail ?? "your account"}, marked [Test].</p>
              <Button
                variant="outline"
                className="mt-3"
                disabled={test.pending || started}
                onClick={() =>
                  void test.run(
                    () => sendAnnouncementTest(input),
                    (r) => r.ok && setTestedVersion(version),
                  )
                }
              >
                <Mail className="size-4" />
                {test.pending ? "Sending test…" : "Send me a test"}
              </Button>
              <div className="mt-2">
                <FormMessage result={test.result} />
              </div>
            </li>
            <li>
              <p className="font-semibold text-mist">2. Send to every member</p>
              <p className="mt-1 text-sm text-lichen">
                {audience} member{audience === 1 ? "" : "s"} will get it (people who turned news emails off are left
                out). It goes in batches of 50; you can press again safely, nobody gets it twice.
              </p>
              {!started ? (
                <label className="mt-3 flex items-start gap-3 text-sm text-mist">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-[#FFE600]"
                    checked={confirmed}
                    disabled={!tested}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                  <span>
                    I&apos;ve checked the test email and want to send this to {audience} member
                    {audience === 1 ? "" : "s"}.
                    {!tested ? (
                      <span className="block text-lichen">Send yourself a test of this version first.</span>
                    ) : null}
                  </span>
                </label>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-3">
                {remaining === 0 ? (
                  <Button variant="outline" onClick={startOver}>
                    Write another email
                  </Button>
                ) : (
                  <Button
                    disabled={send.pending || (!started && (!confirmed || !tested)) || audience === 0}
                    onClick={() =>
                      void send.run(
                        () => sendAnnouncement(input),
                        (r) => {
                          if (r.ok && typeof r.data?.remaining === "number") setRemaining(r.data.remaining);
                        },
                      )
                    }
                  >
                    <Send className="size-4" />
                    {send.pending
                      ? "Sending…"
                      : started
                        ? "Send the next batch"
                        : `Send to ${audience} member${audience === 1 ? "" : "s"}`}
                  </Button>
                )}
              </div>
              <div className="mt-2">
                <FormMessage result={send.result} />
              </div>
            </li>
          </ol>
        </section>
      </div>
    </div>
  );
}
