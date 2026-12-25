import type { Metadata, Viewport } from "next";
import "./fonts.generated.css";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { RuidoProvider } from "@/lib/sound";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { SITE_PROFILE } from "@/data/site-content";

export const metadata: Metadata = {
  title: SITE_PROFILE.name,
  description: SITE_PROFILE.metaDescription,
  icons: {
    icon: "/images/favicon.png",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <meta name="darkreader-lock" />
        <meta name="theme-color" content="#FFFFFF" />
        <link rel="preload" as="image" href={SITE_PROFILE.heroPoster} fetchPriority="high" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col antialiased font-sans">
        <ThemeProvider>
          <RuidoProvider />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
