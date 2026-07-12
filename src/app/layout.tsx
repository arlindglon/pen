import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { SessionProviderWrapper } from "@/components/providers/session-provider";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { TopContactBanner } from "@/components/shared/top-contact-banner";
import { InfoBar } from "@/components/shared/info-bar";
import { FloatingSalaryNotification } from "@/components/shared/floating-salary-notification";
import { StickyContactButton } from "@/components/shared/sticky-contact-button";
import { NotificationBell } from "@/components/shared/notification-bell";
import { APP_NAME, APP_DESCRIPTION } from "@/lib/constants";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${APP_NAME} - Trusted Parcel Work from Home | Bangladesh`,
  description: APP_DESCRIPTION,
  keywords: [
    "parcel work Bangladesh",
    "home work Bangladesh",
    "online income BD",
    "parcel work from home",
    "trusted online work",
    "Bangladesh part time job",
  ],
  authors: [{ name: APP_NAME }],
  openGraph: {
    title: `${APP_NAME} - Trusted Parcel Work from Home`,
    description: APP_DESCRIPTION,
    siteName: APP_NAME,
    type: "website",
    locale: "bn_BD",
  },
  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description: APP_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <SessionProviderWrapper>
            <TopContactBanner />
            <Navbar />
            <InfoBar />
            <main className="flex-1">{children}</main>
            <Footer />
            <FloatingSalaryNotification />
            <NotificationBell />
            <StickyContactButton />
            <Toaster />
            <SonnerToaster />
          </SessionProviderWrapper>
        </ThemeProvider>
      </body>
    </html>
  );
}
