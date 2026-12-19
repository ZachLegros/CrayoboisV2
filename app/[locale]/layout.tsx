import { Analytics } from "@vercel/analytics/react";
import type { Viewport } from "next";
import { Besley, Hanken_Grotesk } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import Footer from "@/components/Footer";
import { CurrencyProvider } from "@/components/LocalPrice";
import NavBar from "@/components/NavBar";
import { Toaster } from "@/components/ui/toaster";
import { routing } from "@/i18n/routing";
import { getLocalCurrency } from "@/lib/currency";
import "../globals.css";
import { Providers } from "../providers";

const fontSans = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
});

// A Clarendon, like the wood type and the maker's plates of old machines
const fontDisplay = Besley({
  subsets: ["latin"],
  variable: "--font-besley",
});

export const viewport: Viewport = {
  themeColor: "#f3ede2",
  colorScheme: "light",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = (await import(`../../messages/${locale}.json`)).default;

  return {
    metadataBase: new URL("https://crayobois.ca"),
    title: messages.metadata.title,
    description: messages.metadata.description,
    appleWebApp: true,
    manifest: "/site.webmanifest",
    icons: [
      {
        rel: "icon",
        type: "image/png",
        sizes: "16x16",
        url: "/favicon-16x16.png",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "32x32",
        url: "/favicon-32x32.png",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "192x192",
        url: "/android-chrome-192x192.png",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "512x512",
        url: "/android-chrome-512x512.png",
      },
      { rel: "apple-touch-icon", url: "/apple-touch-icon.png" },
    ],
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const [messages, currency] = await Promise.all([
    getMessages(),
    getLocalCurrency(),
  ]);

  return (
    <html lang={locale} className={`${fontSans.variable} ${fontDisplay.variable}`}>
      <body className="bg-background font-sans text-foreground antialiased">
        <Providers>
          <NextIntlClientProvider messages={messages}>
            <CurrencyProvider currency={currency}>
              <div className="flex min-h-dvh flex-col">
                <NavBar />
                <main id="main" className="flex flex-auto flex-col">
                  {children}
                </main>
                <Footer />
              </div>
            </CurrencyProvider>
            <Toaster />
            {process.env.VERCEL_ENV === "production" && <Analytics />}
          </NextIntlClientProvider>
        </Providers>
      </body>
    </html>
  );
}
