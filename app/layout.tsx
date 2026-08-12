import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ResuCraft AI | Premium Resume Versioning & ATS Optimization Platform",
  description: "A private, AI-powered productivity platform to manage, version, compile, and optimize LaTeX resumes for target jobs utilizing Gemini 1.5/2.0/3.5.",
  keywords: ["LaTeX", "Resume Builder", "ATS Optimization", "Gemini AI", "Version Control", "PDF compiler"],
  authors: [{ name: "Antigravity" }],
  viewport: "width=device-width, initial-scale=1",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans min-h-full bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-50 transition-colors duration-300 flex flex-col antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
