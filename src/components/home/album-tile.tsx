import Link from "next/link";
import type { GalleryAlbum } from "@/lib/drive";
import s from "./home.module.css";

/** A gallery album as a square photo tile; opens that album in the gallery. */
export function AlbumTile({ album }: { album: GalleryAlbum }) {
  const cover = album.images[0];
  return (
    <Link href={`/gallery?album=${encodeURIComponent(album.id)}`} className={s.album}>
      {/* eslint-disable-next-line @next/next/no-img-element -- signed, resized gallery photo */}
      <img src={cover.src[480]} srcSet={`${cover.src[480]} 480w, ${cover.src[960]} 960w`} sizes="14rem" alt="" loading="lazy" decoding="async" />
      <span className={s.albumText}>
        <b>{album.name}</b>
        <small>{album.images.length} photos</small>
      </span>
    </Link>
  );
}
