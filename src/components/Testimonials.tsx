"use client";

import { siteData } from "@/lib/data";
import { AnimatedSection } from "./AnimatedSection";

import { motion } from "framer-motion";

export function Testimonials() {
  const doubledTestimonials = [...siteData.testimonials, ...siteData.testimonials, ...siteData.testimonials];

  return (
    <section className="relative py-16 sm:py-20 md:py-28 lg:py-36 overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] aurora-blob bg-accent/10" />

      <div className="relative z-10">
        <AnimatedSection className="text-center mb-12 sm:mb-16 md:mb-20 px-4 sm:px-6">
          <div className="inline-flex items-center gap-4 mb-3">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-accent-pink" />
            <p className="text-sm font-mono text-accent-pink tracking-[0.3em] uppercase">
              Testimonials
            </p>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-accent-pink" />
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold">
            What People <span className="gradient-text">Say</span>
          </h2>
        </AnimatedSection>

        <div className="relative">
          <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-20 md:w-32 bg-gradient-to-r from-[#030014] to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-20 md:w-32 bg-gradient-to-l from-[#030014] to-transparent z-10 pointer-events-none" />

          <div className="flex gap-4 sm:gap-6 animate-[marquee_30s_linear_infinite] hover:[animation-play-state:paused]" style={{ width: "max-content" }}>
            {doubledTestimonials.map((item, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -8, scale: 1.02 }}
                className="group relative w-[280px] sm:w-[340px] md:w-[400px] shrink-0 p-5 sm:p-6 md:p-8 rounded-2xl glass glow-box hover:glow-box-strong transition-all duration-500"
              >
                <div className="absolute top-4 right-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <svg className="w-12 h-12 text-accent-pink" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                  </svg>
                </div>

                <p className="text-base sm:text-lg leading-relaxed text-muted group-hover:text-foreground transition-colors italic">
                  &ldquo;{item.text}&rdquo;
                </p>
                <div className="mt-6 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-accent-pink to-accent flex items-center justify-center text-xs font-bold text-white">
                    {item.author.charAt(0)}
                  </div>
                  <p className="text-sm font-mono text-accent-light">
                    {item.author}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
