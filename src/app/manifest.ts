import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TalabLink · رابط طلب",
    short_name: "رابط طلب",
    description: "كتالوك الطلبات والمتاجر عبر واتساب",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#168348",
    orientation: "portrait-primary",
    lang: "ar",
    dir: "rtl",
    icons: [
      {
        src: "/pwa-icon?size=192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-icon?size=512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
