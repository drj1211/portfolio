"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { siteData } from "@/lib/data";

const footerLinks = [
  { label: "Home", href: "/" },
  { label: "Experience", href: "/#experience" },
  { label: "Expertise", href: "/#expertise" },
  { label: "Projects", href: "/#projects" },
  { label: "Contact", href: "/contact" },
];

export function Footer() {
  return (
    <footer className="relative border-t border-border overflow-hidden">
      <div className="absolute inset-0 noise-overlay">
        <div className="absolute inset-0 bg-gradient-to-b from-surface/50 to-[#030014]" />
      </div>

      <div className="absolute top-0 inset-x-0 h-px">
        <div className="h-full bg-gradient-to-r from-transparent via-accent-pink to-transparent opacity-50" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 md:py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 lg:gap-12">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-block text-3xl font-bold mb-4">
              <span className="gradient-text">{siteData.name.split(" ")[0]}</span>
              <span className="text-accent-pink">.</span>
            </Link>
            <p className="text-muted leading-relaxed max-w-md">
              Sr. Software Engineer crafting robust solutions — mobile, web,
              and backend. Let&apos;s build something amazing together.
            </p>
            <div className="mt-6 flex gap-3">
              {["F", "D", "K"].map((letter, i) => {
                const colors = ["#f72585", "#7c3aed", "#06d6a0"];
                return (
                  <motion.div
                    key={letter}
                    whileHover={{ scale: 1.1, y: -3 }}
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold glass cursor-default"
                    style={{
                      color: colors[i],
                      boxShadow: `0 0 15px ${colors[i]}15`,
                    }}
                  >
                    {letter}
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-mono text-accent-pink uppercase tracking-[0.2em] mb-5">
              Navigation
            </h4>
            <div className="flex flex-col gap-3">
              {footerLinks.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group flex items-center gap-2 text-muted hover:text-foreground transition-colors text-sm"
                >
                  <span className="w-0 h-px bg-gradient-to-r from-accent-pink to-accent group-hover:w-3 transition-all duration-300" />
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-mono text-accent-cyan uppercase tracking-[0.2em] mb-5">
              Contact
            </h4>
            <div className="flex flex-col gap-3 text-sm">
              <a
                href={`mailto:${siteData.email}`}
                className="text-muted hover:text-foreground transition-colors break-all"
              >
                {siteData.email}
              </a>
              {siteData.phone.map((p) => (
                <a
                  key={p}
                  href={`tel:${p}`}
                  className="text-muted hover:text-foreground transition-colors"
                >
                  {p}
                </a>
              ))}
              <a
                href={siteData.cvLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-accent-orange hover:text-accent-light transition-colors mt-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                Download CV
              </a>
            </div>
          </div>
        </div>

        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="mt-10 sm:mt-12 md:mt-16 pt-6 sm:pt-8 border-t border-border/50 origin-center"
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted/50">
              &copy; {new Date().getFullYear()} {siteData.name}. All rights reserved.
            </p>
            <p className="text-sm text-muted/30 font-mono">
              Next.js + Tailwind + Framer Motion
            </p>
          </div>
        </motion.div>
      </div>
    </footer>
  );
}
