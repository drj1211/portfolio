"use client";

import { siteData } from "@/lib/data";
import { AnimatedSection } from "./AnimatedSection";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";

export function Timeline() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section className="relative py-16 sm:py-20 md:py-28 lg:py-36 overflow-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] aurora-blob bg-accent-pink/10" style={{ animationDelay: "2s" }} />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] aurora-blob bg-accent-cyan/10" style={{ animationDelay: "5s" }} />

      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6">
        <AnimatedSection className="text-center mb-12 sm:mb-16 md:mb-20">
          <div className="inline-flex items-center gap-4 mb-3">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-accent-cyan" />
            <p className="text-sm font-mono text-accent-cyan tracking-[0.3em] uppercase">
              Career Path
            </p>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-accent-cyan" />
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold">
            Work <span className="gradient-text">Experience</span>
          </h2>
        </AnimatedSection>

        <div ref={ref} className="relative">
          <div className="absolute left-6 md:left-1/2 top-0 bottom-0 w-px md:-translate-x-px overflow-hidden">
            <motion.div
              initial={{ height: "0%" }}
              animate={isInView ? { height: "100%" } : { height: "0%" }}
              transition={{ duration: 2, ease: "easeOut" }}
              className="w-full bg-gradient-to-b from-accent-pink via-accent to-accent-cyan glow-neon-line"
            />
          </div>

          {siteData.experience.map((exp, i) => (
            <AnimatedSection
              key={i}
              delay={0.25 * i}
              direction={i % 2 === 0 ? "left" : "right"}
              className={`relative flex items-center mb-10 sm:mb-12 md:mb-16 last:mb-0 ${
                i % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
              }`}
            >
              <div className="hidden md:block w-1/2" />

              <div className="absolute left-6 md:left-1/2 -translate-x-1/2 z-10">
                <motion.div
                  animate={
                    exp.isCurrent
                      ? { scale: [1, 1.3, 1], boxShadow: ["0 0 0px rgba(247,37,133,0)", "0 0 25px rgba(247,37,133,0.6)", "0 0 0px rgba(247,37,133,0)"] }
                      : {}
                  }
                  transition={{ duration: 2, repeat: Infinity }}
                  className={`w-4 h-4 rounded-full border-2 ${
                    exp.isCurrent
                      ? "bg-accent-pink border-accent-pink"
                      : "bg-surface border-accent/50"
                  }`}
                />
              </div>

              <div className="ml-12 sm:ml-14 md:ml-0 md:w-1/2 md:px-10">
                <motion.div
                  whileHover={{ y: -6, scale: 1.02 }}
                  className="group relative p-5 sm:p-6 md:p-7 rounded-2xl gradient-border glow-box hover:glow-box-strong transition-all duration-500"
                >
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-accent/5 to-accent-pink/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative z-10">
                    {exp.isCurrent && (
                      <span className="inline-flex items-center gap-2 mb-3 px-3 py-1 text-xs font-mono rounded-full bg-accent-pink/10 text-accent-pink border border-accent-pink/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-pink animate-pulse" />
                        Current
                      </span>
                    )}
                    <h3 className="text-lg font-semibold group-hover:gradient-text transition-all duration-300">
                      {exp.role}
                    </h3>
                    <p className="text-muted mt-1.5">{exp.company}</p>
                    <p className="text-sm text-accent-light/50 font-mono mt-3">
                      {exp.period}
                    </p>
                  </div>
                </motion.div>
              </div>
            </AnimatedSection>
          ))}
        </div>
      </div>
      <div className="section-divider mt-16 sm:mt-20 md:mt-28" />
    </section>
  );
}
