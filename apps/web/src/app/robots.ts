import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/how-it-works", "/coverage", "/privacy", "/terms", "/support"],
      disallow: ["/dashboard", "/bookings", "/alerts", "/settings", "/privacy/export", "/privacy/delete", "/api/"],
    },
  };
}
