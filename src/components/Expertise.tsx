"use client";

import { siteData } from "@/lib/data";
import { AnimatedSection } from "./AnimatedSection";

import { motion } from "framer-motion";

const iconMap: Record<string, React.ReactNode> = {
  lightbulb: (
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>
  ),
  cpu: (
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg>
  ),
  layout: (
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>
  ),
  smartphone: (
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><path d="M12 18h.01"/></svg>
  ),
  globe: (
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
  ),
};

const cardColors = ["#f72585", "#7c3aed", "#06d6a0", "#fb8500", "#61dafb"];

const orbitSkills = [
  { ring: 0, skills: ["React", "Next.js", "TypeScript"], radius: 120, duration: 20, color: "#61dafb" },
  { ring: 1, skills: ["Flutter", "Dart", "Kotlin", "Node.js"], radius: 180, duration: 28, color: "#7c3aed" },
  { ring: 2, skills: ["Python", "Firebase", "GraphQL", "REST APIs", "Tailwind CSS"], radius: 240, duration: 36, color: "#06d6a0" },
];

function SkillOrbit() {
  return (
    <div className="hidden lg:flex items-center justify-center my-16">
      <div className="relative w-[520px] h-[520px]">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="w-16 h-16 rounded-full bg-gradient-to-r from-accent-pink via-accent to-accent-cyan flex items-center justify-center"
          >
            <span className="text-white font-bold text-xl">&lt;/&gt;</span>
          </motion.div>
        </div>

        {orbitSkills.map((orbit) => (
          <div key={orbit.ring}>
            <motion.div
              className="absolute top-1/2 left-1/2 rounded-full border"
              style={{
                width: orbit.radius * 2,
                height: orbit.radius * 2,
                marginLeft: -orbit.radius,
                marginTop: -orbit.radius,
                borderColor: `${orbit.color}15`,
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: orbit.duration * 2, repeat: Infinity, ease: "linear" }}
            />

            <motion.div
              className="absolute top-1/2 left-1/2"
              style={{ width: 0, height: 0 }}
              animate={{ rotate: orbit.ring % 2 === 0 ? 360 : -360 }}
              transition={{ duration: orbit.duration, repeat: Infinity, ease: "linear" }}
            >
              {orbit.skills.map((skill, i) => {
                const angle = (i / orbit.skills.length) * Math.PI * 2;
                const x = Math.round(Math.cos(angle) * orbit.radius);
                const y = Math.round(Math.sin(angle) * orbit.radius);

                return (
                  <motion.div
                    key={skill}
                    className="absolute"
                    style={{
                      left: x,
                      top: y,
                      transform: "translate(-50%, -50%)",
                    }}
                    animate={{ rotate: orbit.ring % 2 === 0 ? -360 : 360 }}
                    transition={{ duration: orbit.duration, repeat: Infinity, ease: "linear" }}
                  >
                    <div
                      className="px-3 py-1.5 text-xs font-mono rounded-full glass whitespace-nowrap"
                      style={{
                        color: orbit.color,
                        boxShadow: `0 0 12px ${orbit.color}20`,
                        borderColor: `${orbit.color}30`,
                        border: `1px solid ${orbit.color}20`,
                      }}
                    >
                      {skill}
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Expertise() {
  return (
    <section id="expertise" className="relative py-16 sm:py-20 md:py-28 lg:py-36 noise-overlay overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-30" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <AnimatedSection className="text-center mb-12 sm:mb-16 md:mb-20">
          <div className="inline-flex items-center gap-4 mb-3">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-accent-orange" />
            <p className="text-sm font-mono text-accent-orange tracking-[0.3em] uppercase">
              What I Do
            </p>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-accent-orange" />
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold">
            Areas of <span className="gradient-text">Expertise</span>
          </h2>
        </AnimatedSection>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
          {siteData.expertise.map((item, i) => {
            const color = cardColors[i % cardColors.length];
            return (
              <AnimatedSection key={item.title} delay={0.15 * i}>
                <motion.div
                  whileHover={{ y: -12, rotateY: 5, rotateX: -5 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20 }}
                  className="group relative p-5 sm:p-6 md:p-8 rounded-2xl overflow-hidden cursor-default"
                  style={{ perspective: "1000px" }}
                >
                  <div
                    className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    style={{
                      background: `radial-gradient(circle at 50% 0%, ${color}15, transparent 70%)`,
                    }}
                  />
                  <div className="absolute inset-0 rounded-2xl gradient-border" />
                  <div className="absolute inset-px rounded-2xl bg-surface" />

                  <div className="relative z-10 text-center">
                    <motion.div
                      whileHover={{ rotate: [0, -10, 10, 0], scale: 1.1 }}
                      transition={{ duration: 0.5 }}
                      className="mx-auto mb-4 sm:mb-6 w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center"
                      style={{
                        background: `linear-gradient(135deg, ${color}20, ${color}05)`,
                        color: color,
                        boxShadow: `0 0 30px ${color}15`,
                      }}
                    >
                      {iconMap[item.icon]}
                    </motion.div>
                    <h3 className="text-sm sm:text-base lg:text-lg font-semibold transition-colors duration-300" style={{ color: "var(--foreground)" }}>
                      <span className="group-hover:gradient-text">{item.title}</span>
                    </h3>
                  </div>
                </motion.div>
              </AnimatedSection>
            );
          })}
        </div>

        <AnimatedSection delay={0.3}>
          <SkillOrbit />
        </AnimatedSection>

        <AnimatedSection delay={0.4} className="mt-8 lg:mt-0">
          <div className="flex flex-wrap justify-center gap-3 lg:hidden">
            {siteData.skills.map((skill) => (
              <motion.span
                key={skill}
                whileHover={{
                  scale: 1.12,
                  y: -6,
                  boxShadow: "0 0 25px rgba(124,58,237,0.3), 0 0 50px rgba(247,37,133,0.15)",
                }}
                className="px-5 py-2.5 text-sm font-mono glass rounded-full text-accent-light/70 hover:text-foreground cursor-default transition-colors duration-300"
              >
                {skill}
              </motion.span>
            ))}
          </div>
        </AnimatedSection>
      </div>
      <div className="section-divider mt-16 sm:mt-20 md:mt-28" />
    </section>
  );
}
