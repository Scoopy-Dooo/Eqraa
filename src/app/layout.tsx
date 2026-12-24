import "./globals.css";
import type { Metadata, Viewport } from "next";
import { defaultLocale, dir } from "@/i18n/messages";

const APP_URL = "https://eqraa-quraan.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),

  title: {
    default: "إقرأ | ختمة قرآن جماعية يومية",
    template: "%s | إقرأ",
  },
  description:
    "تطبيق إقرأ: ختمة قرآن جماعية يومية بنظام Rotation — كل عضو يقرأ جزءاً واحداً كل يوم حتى تكتمل الختمة. انضم لمجموعتك وتابع تقدّمك يومياً.",

  keywords: [
    "ختمة قرآن", "قراءة قرآن جماعية", "إقرأ", "Eqraa",
    "ختمة يومية", "تطبيق قرآن", "مجموعة قرآن", "قرآن كريم",
  ],

  authors: [{ name: "Mohamed Saad" }],
  creator: "Mohamed Saad",

  // Open Graph — بيظهر لما تشارك الرابط في واتساب وتويتر وغيره
  openGraph: {
    type: "website",
    locale: "ar_SA",
    url: APP_URL,
    siteName: "إقرأ | Eqraa",
    title: "إقرأ | ختمة قرآن جماعية يومية",
    description:
      "كل عضو يقرأ جزءاً واحداً كل يوم — الجزء يتبدّل يومياً حتى تكتمل الختمة. تابع Streak وترتيبك مع مجموعتك.",
    images: [
      {
        url: "/icons/og-image.png",
        width: 1200,
        height: 630,
        alt: "إقرأ — ختمة قرآن جماعية يومية",
      },
    ],
  },

  // Twitter Card
  twitter: {
    card: "summary_large_image",
    title: "إقرأ | ختمة قرآن جماعية يومية",
    description: "كل عضو يقرأ جزءاً واحداً كل يوم — تابع تقدّمك مع مجموعتك.",
    images: ["/icons/og-image.png"],
  },

  // PWA & icons
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "إقرأ",
  },
  icons: {
    icon: [
      { url: "/icons/icon-16.png",  sizes: "16x16",   type: "image/png" },
      { url: "/icons/icon-32.png",  sizes: "32x32",   type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-180.png", sizes: "180x180", type: "image/png" },
    ],
  },

  // يساعد Google على فهرسة الصفحة بشكل صحيح
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },

  // Canonical URL
  alternates: {
    canonical: APP_URL,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1E6B5A",
};

const themeInit = `try{var t=localStorage.getItem("eqraa-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang={defaultLocale} dir={dir(defaultLocale)} suppressHydrationWarning>
      <head>
        <meta name="google-site-verification" content="6zedN95CygzJMyIiYs1YLf-xhKvOYjb3fZJZVQhvt3Q" />
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <a href="#main" className="skip-link">تجاوز إلى المحتوى</a>
        {children}
        <footer dir="ltr" className="border-t border-line px-6 py-5 text-center text-xs text-muted">
          © 2026 Eqraa · Made with 💚 by Mohamed Saad
        </footer>
      </body>
    </html>
  );
}
