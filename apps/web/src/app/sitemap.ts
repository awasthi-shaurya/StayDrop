import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://staydrop.example.com/" },
    { url: "https://staydrop.example.com/how-it-works" },
    { url: "https://staydrop.example.com/coverage" },
    { url: "https://staydrop.example.com/privacy" },
    { url: "https://staydrop.example.com/terms" },
    { url: "https://staydrop.example.com/support" },
  ];
}
