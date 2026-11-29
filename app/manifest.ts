import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Paisa — expenses & savings",
    short_name: "Paisa",
    description: "Track spending, settle up with friends, and grow your savings.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F8F7",
    theme_color: "#0E8A5F",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
