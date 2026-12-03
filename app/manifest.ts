import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wave Music", short_name: "Wave", description: "Your music, your world.",
    start_url: "/", display: "standalone", background_color: "#080a08",
    theme_color: "#080a08", orientation: "portrait",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }]
  };
}