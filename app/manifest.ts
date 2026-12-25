import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PulseCoach",
    short_name: "PulseCoach",
    description: "A text-based health accountability coach.",
    start_url: "/",
    id: "/",
    display: "standalone",
    background_color: "#fff3e2",
    theme_color: "#ffd2b0",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
