import type { Metadata } from "next";
import Script from "next/script";
import { Playfair_Display, DM_Sans, Inter, Noto_Nastaliq_Urdu, Noto_Sans_Gurmukhi } from "next/font/google";
import "./globals.css";
import { mobileApplicationJsonLd } from "@/lib/appFacts";

const playfair = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
});

// Blog headings only: the closest open face to the grotesk Medium sets its titles in.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

// Gurmukhi glyphs fall through DM Sans to this face, so Punjabi words in the
// body and the phrase cards render in a matching, properly hinted script font.
const notoGurmukhi = Noto_Sans_Gurmukhi({
  variable: "--font-noto-sans-gurmukhi",
  subsets: ["gurmukhi"],
  weight: ["400", "500", "600", "700"],
});

const notoNastaliq = Noto_Nastaliq_Urdu({
  variable: "--font-noto-nastaliq-urdu",
  subsets: ["arabic"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.alfaazo.com"),
  title: {
    default: "Alfaazo — Learn Punjabi with Bite-Sized Lessons",
    template: "%s — Alfaazo",
  },
  description:
    "Learn Punjabi with Alfaazo: Gurmukhi script, everyday phrases and conversations with native audio in bite-sized lessons. Free to download on iOS and Android.",
  keywords: [
    "learn Punjabi",
    "best app to learn Punjabi",
    "Punjabi learning app",
    "learn Punjabi online free",
    "Gurmukhi script",
    "Punjabi language",
    "Punjabi phrases",
    "learn Punjabi for beginners",
    "how to learn Punjabi",
    "learn Punjabi fast",
    "Punjabi app 2026",
    "Alfaazo",
    "Alfaazo app",
    "learn Gurmukhi",
    "Punjabi alphabet",
    "Punjabi greetings",
    "is Punjabi hard to learn",
    "Punjabi vs Hindi",
    "language learning app",
    "heritage language",
  ],
  authors: [{ name: "Codefeb", url: "https://codefeb.com" }],
  creator: "Codefeb",
  publisher: "Codefeb",
  openGraph: {
    title: "Alfaazo — Learn Punjabi with Bite-Sized Lessons",
    description:
      "Master Punjabi — Gurmukhi script, everyday phrases, and real-world conversations. Free on iOS & Android.",
    siteName: "Alfaazo",
    type: "website",
    url: "https://www.alfaazo.com",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Alfaazo — Learn Punjabi with Bite-Sized Lessons",
    description:
      "Master Punjabi — Gurmukhi script, everyday phrases, and real-world conversations. Free on iOS & Android.",
    creator: "@codefeb",
  },
  alternates: {
    canonical: "https://www.alfaazo.com",
  },
  itunes: {
    appId: "6759987308",
    appArgument: "https://www.alfaazo.com",
  },
  appLinks: {
    ios: {
      url: "https://www.alfaazo.com",
      app_store_id: "6759987308",
    },
    android: {
      package: "com.alfaazo.app",
      app_name: "Alfaazo",
    },
    web: {
      url: "https://www.alfaazo.com",
      should_fallback: true,
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Codefeb",
      url: "https://codefeb.com",
      logo: "https://www.alfaazo.com/logo.png",
      sameAs: [
        "https://www.instagram.com/alfaazoapp",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        url: "https://www.alfaazo.com/contact",
      },
    },
    {
      "@type": "WebSite",
      name: "Alfaazo",
      url: "https://www.alfaazo.com",
      inLanguage: "en",
      description:
        "Learn Punjabi with bite-sized lessons crafted with cultural love.",
      publisher: { "@type": "Organization", name: "Codefeb" },
    },
    {
      "@type": "Course",
      name: "Learn Punjabi with Alfaazo",
      description:
        "Punjabi language course covering Gurmukhi script, everyday phrases, and real-world conversations through bite-sized lessons; the first section is free.",
      provider: { "@type": "Organization", name: "Codefeb" },
      isAccessibleForFree: true,
      inLanguage: "en",
      teaches: "Punjabi language",
      availableLanguage: "pa",
      url: "https://www.alfaazo.com",
    },
    // Site-wide app nodes carry no aggregateRating: a self-published 5★ from
    // one review was producing review snippets on every article. /app shows
    // the live App Store rating in its text and adds it there only.
    ...mobileApplicationJsonLd(),
  ],
};

// GA4 runs only on the real production deployment. Dev-server page loads and
// Vercel preview builds were showing up as users (Oct 2026), swamping the
// handful of real visitors. A local `next start` of a production build still
// reports, which is fine for a one-off smoke test.
const GA_ID = "G-R64WSHTNE7";
const GA_ENABLED =
  process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${dmSans.variable} ${inter.variable} ${notoNastaliq.variable} ${notoGurmukhi.variable} antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>{children}</body>
      {GA_ENABLED && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_ID}');
            `}
          </Script>
        </>
      )}
    </html>
  );
}
