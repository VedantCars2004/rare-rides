import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rare Rides — Real-world car hunting",
    short_name: "Rare Rides",
    description:
      "Spot real cars, reveal collectibles, and build your garage with friends.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#080e14",
    theme_color: "#080e14",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
