import type { MetadataRoute } from "next";
import { serverEnv } from "@/lib/server/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/account", "/checkout"],
      },
    ],
    sitemap: `${serverEnv.appUrl}/sitemap.xml`,
  };
}
