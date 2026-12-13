import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Clarity — Personal External Brain",
    short_name: "Clarity",
    description:
      "Reduce mental clutter and focus on what to do today, your long-term goals, and your progress.",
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
