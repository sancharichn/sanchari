"use client";

import { useRef, useState } from "react";
import { FolderOpen, ImagePlus, Link2, Trash2 } from "lucide-react";
import { previewShopImage, uploadShopImage } from "@/actions/shop";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { driveFileIdFromUrl } from "@/lib/image-links";
import { SHOP_IMAGE_MAX_SIDE, uploadedImageId } from "@/lib/shop-upload";

/** Shrinks a photo in the browser so uploads stay small (most phone photos are 3–8 MB). */
async function shrink(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, SHOP_IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  // Older Safari can't make WebP and quietly returns PNG; JPEG is the small fallback.
  let blob = await encode("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg");
  if (!blob) throw new Error("encode failed");
  return { blob, width, height };
}

export type DrivePhoto = { id: string; name: string; thumb: string; preview: string };

export function ShopProductPhoto({
  name,
  value,
  preview,
  drivePhotos,
  onChange,
}: {
  name: string;
  value: string;
  preview: string | null;
  drivePhotos: DrivePhoto[];
  onChange: (imageUrl: string, preview: string | null) => void;
}) {
  const chosenDriveId = driveFileIdFromUrl(value);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [showLink, setShowLink] = useState(Boolean(value) && !uploadedImageId(value));
  const [broken, setBroken] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    setMessage(null);
    try {
      const { blob, width, height } = await shrink(file);
      const form = new FormData();
      form.set("file", new File([blob], "photo", { type: blob.type }));
      form.set("width", String(width));
      form.set("height", String(height));
      const result = await uploadShopImage(form);
      const url = result.ok && typeof result.data?.imageUrl === "string" ? result.data.imageUrl : null;
      if (url) {
        setBroken(false);
        setShowLink(false);
        onChange(url, url);
      }
      setMessage({ ok: result.ok, text: result.message });
    } catch {
      setMessage({ ok: false, text: "That photo couldn't be read. Try a JPEG or PNG (iPhone HEIC photos open best from Safari)." });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="grid gap-3 rounded-xl border border-ridge bg-night/50 p-3">
      <div className="flex items-start gap-4">
        <div className="relative aspect-[4/3] w-36 shrink-0 overflow-hidden rounded-lg border border-ridge bg-basalt">
          {preview && !broken ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={`Photo of ${name || "the product"}`} className="size-full object-cover" onError={() => setBroken(true)} onLoad={() => setBroken(false)} />
          ) : (
            <p className="grid size-full place-items-center p-2 text-center text-xs text-lichen">
              {broken ? "This link doesn't show a picture" : "No photo yet"}
            </p>
          )}
        </div>
        <div className="grid gap-2">
          <p className="text-sm font-semibold text-mist">Product photo</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={`Upload a photo for ${name || "this product"}`}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-4" />
              {busy ? "Uploading…" : value ? "Replace photo" : "Upload photo"}
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button type="button" size="sm" variant="outline">
                  <FolderOpen className="size-4" />
                  Choose from Drive
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Photos in the Drive Shop folder</DialogTitle>
                  <DialogDescription>
                    Add photos to the Shop folder in the group&apos;s Google Drive and they appear here within a couple of minutes.
                  </DialogDescription>
                </DialogHeader>
                {drivePhotos.length ? (
                  <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {drivePhotos.map((photo) => (
                      <li key={photo.id}>
                        <DialogClose asChild>
                          <button
                            type="button"
                            aria-pressed={chosenDriveId === photo.id}
                            onClick={() => {
                              setBroken(false);
                              setShowLink(false);
                              onChange(`https://drive.google.com/file/d/${photo.id}/view`, photo.preview);
                            }}
                            className="group block w-full overflow-hidden rounded-lg border border-ridge text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal aria-pressed:border-signal aria-pressed:ring-2 aria-pressed:ring-signal"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={photo.thumb} alt="" loading="lazy" className="aspect-[4/3] w-full bg-basalt object-cover transition-opacity group-hover:opacity-80" />
                            <span className="block truncate px-2 py-1.5 text-xs text-lichen">{photo.name}</span>
                          </button>
                        </DialogClose>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 rounded-lg border border-dashed border-ridge p-5 text-sm text-lichen">
                    No photos found. Check that the Shop folder has photos and is shared with the site&apos;s service account (the same way as the gallery).
                  </p>
                )}
              </DialogContent>
            </Dialog>
            <Button type="button" size="sm" variant="outline" onClick={() => setShowLink((v) => !v)} aria-expanded={showLink}>
              <Link2 className="size-4" />
              Paste a link
            </Button>
            {value ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setBroken(false);
                  onChange("", null);
                }}
              >
                <Trash2 className="size-4" />
                Remove
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-lichen">From your phone or computer. It&apos;s shrunk to {SHOP_IMAGE_MAX_SIDE}px before uploading.</p>
        </div>
      </div>
      {showLink ? (
        <label className="grid gap-1.5 text-sm font-semibold">
          Photo link
          <input
            value={uploadedImageId(value) ? "" : value}
            placeholder="https://drive.google.com/file/d/…/view"
            onChange={(e) => onChange(e.target.value, preview)}
            onBlur={async (e) => {
              const link = e.target.value.trim();
              setBroken(false);
              onChange(link, link ? await previewShopImage(link) : null);
            }}
            className="h-11 rounded-lg border border-ridge bg-night px-3 font-normal"
          />
          <span className="text-xs font-normal text-lichen">
            Google Drive links work if the photo is in the Shop folder or shared as &ldquo;Anyone with the link&rdquo;.
          </span>
        </label>
      ) : null}
      {message ? (
        <p role="status" className={message.ok ? "text-sm text-signal" : "text-sm text-ember"}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
