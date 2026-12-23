import type { Metadata } from "next";
import { Geist_Mono, Inter, Manrope } from "next/font/google";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { ChatBot } from "@/components/ChatBot";
import { StageProvider } from "@/components/Stage";
import { RadioCard, RadioGate, RadioProvider } from "@/components/Radio";
import { Shell } from "@/components/Chrome";
import { SceneMount } from "@/components/SceneMount";

const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Dhiraj Singh - Senior Software Developer | React, Next.js, Flutter, GenAI & Full-Stack",
  description:
    "4+ years of experience building cross-platform mobile apps and full-stack web products using Flutter, React, Next.js, Node.js, FastAPI & Python — with GenAI (LLM-driven voice and vision) integrations.",
  openGraph: {
    title: "Dhiraj Singh - Senior Software Developer",
    description:
      "Full-Stack, Mobile & GenAI | React | Next.js | Flutter | Node.js | FastAPI | Odoo | LLM, RAG & Gemini API | Clean Architecture",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistMono.variable} ${inter.variable} ${manrope.variable} antialiased`}>
      <body>
        <StageProvider>
          <RadioProvider>
            <SceneMount />
            <Shell />
            <RadioCard />
            <main>{children}</main>
            <Footer />
            <ChatBot />
            <RadioGate />
          </RadioProvider>
        </StageProvider>
      </body>
    </html>
  );
}
