import type { MetadataRoute } from "next";

/** Lets members install the site as an app on their phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sanchari Chennai",
    short_name: "Sanchari",
    description: "Trips, the planner, your calendar and your trail passport, from the Sanchari Chennai travel community.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    orientation: "portrait",
    categories: ["travel", "social", "lifestyle"],
    icons: [
      { src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/app-icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Trips", url: "/trips" },
      { name: "Trip planner", url: "/planner" },
      { name: "My trail passport", url: "/trail" },
    ],
  };
}
