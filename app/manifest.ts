import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Paisa: expenses & savings",
    short_name: "Paisa",
    description: "Track spending, settle up with friends, and grow your savings.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6F8F7",
    theme_color: "#0E8A5F",
    categories: ["finance", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    shortcuts: [
      { name: "Add expense", short_name: "Add", url: "/?add=1", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Transactions", url: "/transactions" },
      { name: "Friends", url: "/friends" },
    ],
  };
}
