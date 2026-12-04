import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "続き Tsuzuki",
    short_name: "続き",
    description: "続きは、あなたが決める。ファンが生む、縦型ドラマ。",
    lang: "ja",
    start_url: "/ja",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#14162e",
    theme_color: "#14162e",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
