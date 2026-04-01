import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CursorFollower } from "@/components/CursorFollower";
import { ChatBot } from "@/components/ChatBot";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dhiraj Singh - Sr. Software Engineer | React, Next.js, Flutter & Full-Stack Developer",
  description:
    "4+ years of experience building scalable full-stack, web, and mobile applications using React, Next.js, Flutter, Node.js, Kotlin & Python.",
  openGraph: {
    title: "Dhiraj Singh - Sr. Software Engineer",
    description:
      "Full-Stack & Web Development | React | Next.js | Flutter | Node.js | Kotlin | Python | Clean Architecture",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <body className="min-h-screen bg-background text-foreground">
        <CursorFollower />
        <Navbar />
        <main className="overflow-x-hidden">{children}</main>
        <Footer />
        <ChatBot />
      </body>
    </html>
  );
}
