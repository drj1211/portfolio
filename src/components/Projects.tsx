"use client";

import { siteData } from "@/lib/data";
import { AnimatedSection } from "./AnimatedSection";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import Link from "next/link";

function ProjectCard({ project, index }: { project: typeof siteData.projects[number]; index: number }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), { stiffness: 200, damping: 20 });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), { stiffness: 200, damping: 20 });
  const spotlightX = useSpring(useTransform(mouseX, [-0.5, 0.5], [0, 100]), { stiffness: 200, damping: 20 });
  const spotlightY = useSpring(useTransform(mouseY, [-0.5, 0.5], [0, 100]), { stiffness: 200, damping: 20 });

  const holoAngle = useTransform(mouseX, [-0.5, 0.5], [0, 360]);
  const holoX = useTransform(mouseX, [-0.5, 0.5], [-50, 150]);

  function handleMouseMove(e: React.MouseEvent) {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  return (
    <AnimatedSection delay={0.1 * index}>
      <Link href={`/projects/${project.slug}`}>
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX, rotateY, transformPerspective: 1000 }}
        className="group relative rounded-2xl overflow-hidden cursor-pointer"
      >
        <div className="absolute inset-0 gradient-border" />
        <div className="absolute inset-px rounded-2xl bg-surface overflow-hidden">
          <motion.div
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background: useTransform(
                [spotlightX, spotlightY],
                ([x, y]) => `radial-gradient(circle at ${x}% ${y}%, ${project.color}20, transparent 50%)`
              ),
            }}
          />

          <motion.div
            className="absolute inset-0 opacity-0 group-hover:opacity-30 transition-opacity duration-500 pointer-events-none"
            style={{
              background: useTransform(
                [holoX, holoAngle],
                ([x, angle]) =>
                  `linear-gradient(${angle}deg, transparent ${Number(x) - 30}%, rgba(247,37,133,0.3) ${Number(x) - 10}%, rgba(124,58,237,0.4) ${x}%, rgba(6,214,160,0.3) ${Number(x) + 10}%, rgba(251,133,0,0.3) ${Number(x) + 20}%, transparent ${Number(x) + 40}%)`
              ),
            }}
          />
        </div>

        <motion.div
          className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700"
          animate={{
            boxShadow: [
              `0 0 20px ${project.color}20, 0 0 40px ${project.color}10`,
              `0 0 30px ${project.color}30, 0 0 60px ${project.color}15`,
              `0 0 20px ${project.color}20, 0 0 40px ${project.color}10`,
            ],
          }}
          transition={{ duration: 2, repeat: Infinity }}
        />

        <div className="relative z-10">
          <div
            className="h-52 relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${project.color}10, ${project.color}03, ${project.color}08)`,
            }}
          >
            <div className="absolute inset-0 grid-bg opacity-30" />

            <motion.div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
              animate={{ rotate: 360 }}
              transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
            >
              <div
                className="w-32 h-32 rounded-full opacity-20"
                style={{ border: `1px solid ${project.color}` }}
              />
            </motion.div>

            <div className="absolute inset-0 flex items-center justify-center">
              <motion.span
                className="text-8xl font-black opacity-[0.07] group-hover:opacity-[0.15] transition-opacity duration-500"
                style={{ color: project.color }}
                whileHover={{ scale: 1.2 }}
              >
                {project.title.charAt(0)}
              </motion.span>
            </div>

            <div className="absolute top-4 left-4">
              <span
                className="px-3 py-1 text-xs font-mono rounded-full backdrop-blur-sm"
                style={{
                  borderColor: `${project.color}40`,
                  border: `1px solid ${project.color}30`,
                  color: project.color,
                  background: `${project.color}10`,
                }}
              >
                {project.category}
              </span>
            </div>

            <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-surface to-transparent" />
          </div>

          <div className="p-4 sm:p-5 md:p-6">
            <p className="text-xs font-mono mb-2" style={{ color: `${project.color}80` }}>
              {project.date}
            </p>
            <h3 className="text-lg font-semibold leading-snug group-hover:text-foreground transition-colors line-clamp-2">
              {project.title}
            </h3>
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: "100%" }}
              viewport={{ once: true }}
              transition={{ duration: 1, delay: 0.5 + index * 0.1 }}
              className="mt-4 h-px"
              style={{ background: `linear-gradient(90deg, ${project.color}, transparent)` }}
            />
            <div className="mt-4 flex items-center text-sm font-mono opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0" style={{ color: project.color }}>
              <span>View Project</span>
              <motion.svg
                className="ml-2 w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </motion.svg>
            </div>
          </div>
        </div>
      </motion.div>
      </Link>
    </AnimatedSection>
  );
}

export function Projects() {
  return (
    <section id="projects" className="relative py-16 sm:py-20 md:py-28 lg:py-36 overflow-hidden">
      <div className="absolute top-20 left-0 w-[600px] h-[600px] aurora-blob bg-accent/10" style={{ animationDelay: "3s" }} />
      <div className="absolute bottom-20 right-0 w-[500px] h-[500px] aurora-blob bg-accent-pink/10" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <AnimatedSection className="text-center mb-12 sm:mb-16 md:mb-20">
          <div className="inline-flex items-center gap-4 mb-3">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-accent-green" />
            <p className="text-sm font-mono text-accent-green tracking-[0.3em] uppercase">
              Case Studies
            </p>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-accent-green" />
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold">
            Creative <span className="gradient-text">Projects</span>
          </h2>
        </AnimatedSection>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-7">
          {siteData.projects.map((project, i) => (
            <ProjectCard key={project.slug} project={project} index={i} />
          ))}
        </div>
      </div>
      <div className="section-divider mt-16 sm:mt-20 md:mt-28" />
    </section>
  );
}
