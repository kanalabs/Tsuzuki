import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang, LANGS } from "@/lib/i18n";
import { Dela_Gothic_One, Geist, Noto_Sans_JP } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "../globals.css";

// Japanese fonts: Google serves them in unicode-range slices, so a page loads only the glyphs it uses.
const dela = Dela_Gothic_One({ weight: "400", subsets: ["latin"], variable: "--font-dela", display: "swap", preload: false });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
// Fallback for Japanese where Hiragino Sans is missing (Windows, Android, Linux). Macs and iPhones never download it.
const notoJp = Noto_Sans_JP({ subsets: ["latin"], variable: "--font-noto-jp", display: "swap", preload: false });

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(lang);
  return {
    title: { default: `${t.brand} — ${t.tagline}`, template: `%s | ${t.brand}` },
    description: t.home.heroBody,
    metadataBase: new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000"),
  };
}

export const viewport: Viewport = { themeColor: "#14162e", viewportFit: "cover", colorScheme: "dark" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} className={`${dela.variable} ${geist.variable} ${notoJp.variable}`}>
      <body className="min-h-dvh">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
