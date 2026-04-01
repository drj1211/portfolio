"use client";

import { siteData } from "@/lib/data";
import { AnimatedSection } from "./AnimatedSection";

import { motion } from "framer-motion";

export function Experience() {
  return (
    <section id="experience" className="relative py-16 sm:py-20 md:py-28 lg:py-36 noise-overlay overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#030014] via-surface/50 to-[#030014] pointer-events-none" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <AnimatedSection>
          <div className="flex items-center gap-4 mb-3">
            <div className="h-px flex-1 max-w-[60px] bg-gradient-to-r from-accent-pink to-transparent" />
            <p className="text-sm font-mono text-accent-pink tracking-[0.3em] uppercase">
              Core Experience
            </p>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold leading-tight max-w-3xl">
            <span className="gradient-text">{siteData.summary[0].split("in building")[0]}</span>
            {siteData.summary[0].includes("in building") && (
              <span className="text-foreground">in building full-stack & mobile applications</span>
            )}
          </h2>
        </AnimatedSection>

        <div className="mt-8 sm:mt-10 md:mt-14 grid md:grid-cols-2 gap-4 sm:gap-5">
          {siteData.summary.slice(1).map((point, i) => (
            <AnimatedSection key={i} delay={0.08 * i} direction={i % 2 === 0 ? "left" : "right"}>
              <motion.div
                whileHover={{ y: -4, scale: 1.01 }}
                className="group relative p-4 sm:p-5 md:p-6 rounded-2xl gradient-border noise-overlay overflow-hidden cursor-default"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-accent-pink/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative z-10 flex items-start gap-4">
                  <div className="mt-2 shrink-0 w-2 h-2 rounded-full bg-gradient-to-r from-accent-pink to-accent-cyan shadow-[0_0_10px_rgba(247,37,133,0.5)]" />
                  <p className="text-muted group-hover:text-foreground transition-colors duration-300 leading-relaxed">
                    {point}
                  </p>
                </div>
              </motion.div>
            </AnimatedSection>
          ))}
        </div>
      </div>
      <div className="section-divider mt-16 sm:mt-20 md:mt-28" />
    </section>
  );
}
