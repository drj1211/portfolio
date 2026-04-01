"use client";

import { useRef, useEffect, useState } from "react";
import { motion, useInView } from "framer-motion";
import { siteData } from "@/lib/data";
import { AnimatedSection } from "./AnimatedSection";


function FlipDigit({ digit, delay }: { digit: string; delay: number }) {
  const [flipped, setFlipped] = useState(false);
  const [displayDigit, setDisplayDigit] = useState("0");

  useEffect(() => {
    const timeout = setTimeout(() => {
      setFlipped(true);
      setDisplayDigit(digit);
    }, delay);
    return () => clearTimeout(timeout);
  }, [digit, delay]);

  return (
    <div className="relative w-[1em] h-[1.4em] overflow-hidden" style={{ perspective: "400px" }}>
      <motion.div
        initial={{ rotateX: 0 }}
        animate={flipped ? { rotateX: [0, -90, 0] } : {}}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 flex items-center justify-center"
        style={{ transformOrigin: "50% 100%", backfaceVisibility: "hidden" }}
      >
        <div className="relative w-full h-full rounded-lg bg-surface border border-border/30 flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent" />
          <span className="relative z-10 tabular-nums">{displayDigit}</span>
          <div className="absolute left-0 right-0 top-1/2 h-px bg-border/20" />
        </div>
      </motion.div>
    </div>
  );
}

function FlipCounter({ value, suffix, color }: { value: number; suffix: string; color: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const digits = value.toString().split("");

  return (
    <div ref={ref} className="flex items-baseline justify-center gap-1">
      <div
        className="flex gap-0.5 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black"
        style={{
          color: color,
          filter: `drop-shadow(0 0 30px ${color}40)`,
        }}
      >
        {digits.map((d, i) => (
          <FlipDigit
            key={i}
            digit={isInView ? d : "0"}
            delay={isInView ? 300 + i * 200 : 99999}
          />
        ))}
      </div>
      {suffix && (
        <motion.span
          initial={{ opacity: 0, scale: 0 }}
          animate={isInView ? { opacity: 1, scale: 1 } : {}}
          transition={{ delay: 0.8 + digits.length * 0.2, type: "spring", stiffness: 200 }}
          className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black"
          style={{ color: color }}
        >
          {suffix}
        </motion.span>
      )}
    </div>
  );
}

const statColors = ["#f72585", "#7c3aed", "#06d6a0"];

export function Stats() {
  return (
    <section className="relative py-16 sm:py-20 md:py-28 lg:py-36 noise-overlay overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-20" />

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] opacity-[0.07]">
        <motion.div
          className="w-full h-full rounded-full border border-accent/30"
          animate={{ rotate: 360 }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-16 rounded-full border border-accent-pink/30"
          animate={{ rotate: -360 }}
          transition={{ duration: 35, repeat: Infinity, ease: "linear" }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <AnimatedSection className="text-center mb-12 sm:mb-16 md:mb-20">
          <div className="inline-flex items-center gap-4 mb-3">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-accent-light" />
            <p className="text-sm font-mono text-accent-light tracking-[0.3em] uppercase">
              Fun Facts
            </p>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-accent-light" />
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold max-w-2xl mx-auto leading-snug">
            I bring creative problem-solving and
            <span className="gradient-text"> clean architecture </span>
            to every project I build — mobile, web, and backend.
          </h2>
        </AnimatedSection>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
          {siteData.stats.map((stat, i) => {
            const color = statColors[i % statColors.length];
            return (
              <AnimatedSection key={stat.label} delay={0.2 * i}>
                <motion.div
                  whileHover={{
                    scale: 1.06,
                    boxShadow: `0 0 40px ${color}20, 0 0 80px ${color}10`,
                  }}
                  className="group relative p-6 sm:p-8 md:p-10 rounded-2xl text-center overflow-hidden"
                >
                  <div className="absolute inset-0 gradient-border" />
                  <div className="absolute inset-px rounded-2xl bg-surface" />
                  <div
                    className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    style={{ background: `radial-gradient(circle at 50% 50%, ${color}08, transparent 70%)` }}
                  />

                  <div className="relative z-10">
                    <div className="mb-4">
                      <FlipCounter value={stat.value} suffix={stat.suffix} color={color} />
                    </div>
                    <p className="text-muted text-sm font-mono uppercase tracking-[0.2em]">
                      {stat.label}
                    </p>
                  </div>
                </motion.div>
              </AnimatedSection>
            );
          })}
        </div>
      </div>
      <div className="section-divider mt-16 sm:mt-20 md:mt-28" />
    </section>
  );
}
