import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "AI Interview Tutor",
    template: "%s · AI Interview Tutor",
  },
  description:
    "Train for technical interviews with an AI interviewer and see which topics to prepare.",
  applicationName: "AI Interview Tutor",
  keywords: ["AI interview", "mock interview", "technical interview", "interview training"],
  openGraph: {
    title: "AI Interview Tutor",
    description:
      "Written technical interviews with an AI interviewer, a report by topic and progress charts.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Interview Tutor",
    description: "Train for technical interviews with an AI interviewer.",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
