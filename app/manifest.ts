import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Focus — Clarity over brain fog",
    short_name: "Focus",
    description:
      "Clarity over brain fog. Focus on today and your long-term goals.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#174F85",
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
