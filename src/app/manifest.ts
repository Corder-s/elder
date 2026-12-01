import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ElderCare OS — Care, Safety & NGO Operations",
    short_name: "ElderCare OS",
    description: "Compassionate clinical, residential, and multi-tenant NGO management system",
    start_url: "/welcome",
    display: "standalone",
    background_color: "#F5FCFD",
    theme_color: "#008C95",
    orientation: "portrait",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
