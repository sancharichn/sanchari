import type { Metadata } from "next";
import { PageOpening } from "@/components/site/page-opening";
import { GalleryJournal } from "@/components/gallery/gallery-journal";
import { InstagramStrip } from "@/components/site/instagram-strip";
import { getGallery } from "@/lib/drive";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage({ searchParams }: { searchParams: { album?: string } }) {
  const albums = await getGallery();

  return (
    <main id="main">
      <PageOpening title="Gallery" photo={33}>
        <p>Photos from our trips, straight from the group&apos;s shared folder. Each album is one trip.</p>
      </PageOpening>
      <div className="mobile-glass-screen">
      <div className="container py-10 md:py-14">
        <div>
          {albums.length === 0 ? (
            <div className="rounded-panel border border-ridge bg-basalt p-6">
              <p className="text-mist">Photos from our trips will appear here.</p>
              <p className="mt-1 text-sm text-lichen">
                Until then, the latest ones are on{" "}
                <a href={INSTAGRAM_URL} className="text-mist underline underline-offset-4" target="_blank" rel="noopener noreferrer">
                  Instagram @{INSTAGRAM_HANDLE}
                </a>
                .
              </p>
            </div>
          ) : (
            <GalleryJournal albums={albums} initialAlbumId={searchParams.album} />
          )}
        </div>
      </div>

      <InstagramStrip />
      </div>
    </main>
  );
}
