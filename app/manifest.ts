import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Energiskap Tjörn",
    short_name: "Energiskap",
    description:
      "Energi vi gör tillsammans på Tjörn — en förening för demokratisk, lokal och ekologiskt hållbar energi.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5eee0",
    theme_color: "#142028",
    orientation: "portrait",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
