"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, Download, Share, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Registers the service worker once per visit, so the site can be installed and notify. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return null;
}

/**
 * "Sanchari on your phone": install the site as an app (or, on iPhone, how to add it to the home
 * screen) and turn trip notifications on or off for this device.
 */
export function AppSetup({ variant = "card" }: { variant?: "card" | "banner" }) {
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(true);
  const [ios, setIos] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [hidden, setHidden] = useState(variant === "banner");

  useEffect(() => {
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const pushable = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && Boolean(VAPID);
    setPermission(pushable ? Notification.permission : "unsupported");
    if (pushable) navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((sub) => setSubscribed(Boolean(sub))).catch(() => undefined);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    if (variant === "banner") setHidden(localStorage.getItem("sanchari-app-banner") === "dismissed");
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, [variant]);

  const turnOn = useCallback(async () => {
    setBusy(true);
    setNote("");
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        setNote("Notifications are blocked for this site. You can allow them in your browser's site settings.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID) }));
      const res = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub.toJSON()) });
      if (!res.ok) throw new Error("save failed");
      setSubscribed(true);
      setNote("Notifications are on for this device.");
    } catch {
      setNote("Couldn't turn notifications on. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }, []);

  const turnOff = useCallback(async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setSubscribed(false);
      setNote("Notifications are off for this device.");
    } finally {
      setBusy(false);
    }
  }, []);

  const canNotify = permission !== "unsupported";
  const needsInstallForPush = ios && !standalone; // iPhones only allow notifications from the installed app.
  const showInstall = !standalone && (install || ios);
  if (hidden || (variant === "banner" && (subscribed || (!showInstall && !canNotify)))) return null;
  if (variant === "card" && !showInstall && !canNotify) return null;

  return (
    <section aria-labelledby={`app-${variant}`} className={variant === "banner" ? "mx-auto mt-8 max-w-[84rem] px-5" : ""}>
      <div className="glass-panel relative p-5">
        {variant === "banner" ? (
          <button type="button" aria-label="Hide this" onClick={() => { localStorage.setItem("sanchari-app-banner", "dismissed"); setHidden(true); }} className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-lichen hover:bg-white/10 hover:text-mist">
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
        <h2 id={`app-${variant}`} className="flex items-center gap-2 text-lg font-bold text-mist">
          <Smartphone className="size-5 text-signal" aria-hidden="true" /> Sanchari on your phone
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-lichen">
          Open Sanchari like an app, and hear first when registrations open, someone replies to your trip idea, or a special day is coming up.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {install && !standalone ? (
            <Button type="button" onClick={() => void install.prompt().then(() => setInstall(null))}>
              <Download className="size-4" aria-hidden="true" /> Install the app
            </Button>
          ) : null}
          {canNotify && !needsInstallForPush && (permission !== "denied" || subscribed) ? (
            subscribed ? (
              <Button type="button" variant="outline" disabled={busy} onClick={() => void turnOff()}>
                <BellOff className="size-4" aria-hidden="true" /> Turn off notifications
              </Button>
            ) : (
              <Button type="button" variant={install ? "outline" : "default"} disabled={busy} onClick={() => void turnOn()}>
                <Bell className="size-4" aria-hidden="true" /> {busy ? "Turning on…" : "Turn on notifications"}
              </Button>
            )
          ) : null}
        </div>
        {ios && !standalone ? (
          <p className="mt-3 flex flex-wrap items-center gap-1 text-sm text-mist">
            On iPhone: tap <Share className="inline size-4 text-signal" aria-label="Share" /> in Safari, then <b>Add to Home Screen</b>. Open Sanchari from there to turn on notifications.
          </p>
        ) : null}
        {permission === "denied" ? <p className="mt-3 text-sm text-lichen">Notifications are blocked for this site in your browser settings.</p> : null}
        {note ? <p role="status" className="mt-3 text-sm text-lichen">{note}</p> : null}
      </div>
    </section>
  );
}
