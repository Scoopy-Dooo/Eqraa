import type { MetadataRoute } from "next";

const BASE = "https://eqraa-quraan.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/register", "/login"],
        // الصفحات الداخلية (بعد تسجيل الدخول) لا نريد Google يفهرسها
        disallow: ["/home", "/khatmah", "/ranking", "/history", "/profile", "/notifications", "/admin/"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
