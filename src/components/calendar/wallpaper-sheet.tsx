"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type PhoneKind = "iphone" | "android" | "other";

/** Which phone we're on, for the right "set as wallpaper" steps. Null on computers. */
export function phoneKind(): PhoneKind | null {
  if (typeof window === "undefined" || !window.matchMedia("(pointer: coarse)").matches) return null;
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iphone";
  if (/Android/.test(ua)) return "android";
  return "other";
}

/** True when this browser can hand an image file to the phone's Share menu. */
export function canShareFile(file: File) {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    Boolean(navigator.canShare?.({ files: [file] }))
  );
}

export type Wallpaper = { monthName: string; url: string; file: File };

const STEPS: Record<PhoneKind, string[]> = {
  iphone: [
    "In the Share menu, tap Save Image. It goes straight to Photos.",
    "Open Photos, tap the picture, then the Share button.",
    "Scroll down and tap Use as Wallpaper, then Add.",
  ],
  android: [
    "In the Share menu, tap Set as wallpaper (or Use as → Wallpaper) if your phone shows it. You're done.",
    "If it isn't there, save it to Gallery or Photos instead.",
    "Open the picture, tap ⋮ (More), then Set as wallpaper → Lock screen.",
  ],
  other: [
    "In the Share menu, choose Set as wallpaper if it's there.",
    "Otherwise save the image, open it in your photos, and set it as the wallpaper from its menu.",
  ],
};

/**
 * Shown on phones after the wallpaper is made: the steps for this phone, and a button to open
 * the Share menu (again, or for the first time when the browser wanted a fresh tap).
 */
export function WallpaperSheet({
  wallpaper,
  kind,
  shared,
  onShare,
  onClose,
}: {
  wallpaper: Wallpaper | null;
  kind: PhoneKind;
  shared: boolean;
  onShare: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={wallpaper !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        {wallpaper ? (
          <>
            <DialogHeader>
              <DialogTitle>Your {wallpaper.monthName} wallpaper</DialogTitle>
              <DialogDescription>
                {shared
                  ? "Nearly there. To set it as your lock screen:"
                  : "It's ready. Tap the button to save it or set it as your wallpaper."}
              </DialogDescription>
            </DialogHeader>
            <div className="mt-2 flex gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser */}
              <img
                src={wallpaper.url}
                alt={`The ${wallpaper.monthName} wallpaper`}
                className="h-48 w-auto shrink-0 rounded-xl ring-1 ring-ridge"
              />
              <ol className="list-decimal space-y-2 pl-4 text-sm text-mist">
                {STEPS[kind].map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
            <Button size="lg" className="mt-4 w-full" onClick={onShare}>
              <Share2 className="size-5" aria-hidden="true" />
              {shared ? "Open the Share menu again" : "Save or set as wallpaper"}
            </Button>
            {kind === "iphone" ? (
              <p className="mt-3 text-xs text-lichen">
                You can also press and hold the picture and choose Save to Photos.
              </p>
            ) : null}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
