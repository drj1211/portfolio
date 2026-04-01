import { siteData } from "@/lib/data";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AnimatedSection } from "@/components/AnimatedSection";
import Link from "next/link";

type Params = { slug: string };
type Props = { params: Promise<Params> };

export async function generateStaticParams() {
  return siteData.projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = siteData.projects.find((p) => p.slug === slug);
  if (!project) return { title: "Project Not Found" };

  return {
    title: `${project.title} - ${project.subtitle} | Dhiraj Singh`,
    description: project.description,
    openGraph: {
      title: `${project.title} - ${project.subtitle}`,
      description: project.description,
      type: "article",
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = siteData.projects.find((p) => p.slug === slug);
  if (!project) notFound();

  return (
    <section className="relative min-h-screen pt-20 sm:pt-24 md:pt-28 pb-16 sm:pb-20 md:pb-24 overflow-hidden">
      <div
        className="absolute top-10 -left-40 w-[600px] h-[600px] aurora-blob opacity-20"
        style={{ background: `${project.color}15`, animationDelay: "0s" }}
      />
      <div
        className="absolute top-[50%] -right-40 w-[500px] h-[500px] aurora-blob opacity-20"
        style={{ background: `${project.color}10`, animationDelay: "5s" }}
      />
      <div
        className="absolute bottom-20 left-[20%] w-[400px] h-[400px] aurora-blob bg-accent-pink/5"
        style={{ animationDelay: "10s" }}
      />
      <div className="absolute inset-0 grid-bg opacity-15" />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6">
        <AnimatedSection>
          <Link
            href="/#projects"
            className="inline-flex items-center gap-2 text-sm font-mono text-muted hover:text-foreground transition-colors mb-12 group"
          >
            <svg
              className="w-4 h-4 transition-transform group-hover:-translate-x-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7 16l-4-4m0 0l4-4m-4 4h18"
              />
            </svg>
            Back to Projects
          </Link>
        </AnimatedSection>

        <AnimatedSection>
          <div className="relative mb-16">
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <span
                className="px-3 py-1 text-xs font-mono rounded-full"
                style={{
                  border: `1px solid ${project.color}40`,
                  color: project.color,
                  background: `${project.color}10`,
                }}
              >
                {project.category}
              </span>
              <span
                className="px-3 py-1 text-xs font-mono rounded-full"
                style={{
                  border: `1px solid ${project.color}25`,
                  color: `${project.color}cc`,
                  background: `${project.color}08`,
                }}
              >
                {project.platform}
              </span>
              <span className="text-xs font-mono text-muted">{project.date}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-3 sm:mb-4">
              {project.title}
            </h1>
            <p
              className="text-lg sm:text-xl md:text-2xl font-light"
              style={{ color: `${project.color}cc` }}
            >
              {project.subtitle}
            </p>

            <div
              className="mt-8 h-px w-full"
              style={{
                background: `linear-gradient(90deg, ${project.color}, ${project.color}40, transparent)`,
              }}
            />
          </div>
        </AnimatedSection>

        <AnimatedSection delay={0.1}>
          <div className="relative mb-12 sm:mb-16 md:mb-20 p-5 sm:p-6 md:p-8 rounded-2xl glass glow-box">
            <div className="absolute inset-0 rounded-2xl gradient-border" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-5">
                <div
                  className="w-1 h-6 rounded-full"
                  style={{ background: project.color }}
                />
                <h2 className="text-sm font-mono uppercase tracking-[0.2em]" style={{ color: project.color }}>
                  Overview
                </h2>
              </div>
              <p className="text-lg leading-relaxed text-foreground/85">
                {project.description}
              </p>
            </div>
          </div>
        </AnimatedSection>

        {"links" in project && project.links && (
          <AnimatedSection delay={0.15}>
            <div className="mb-16 flex flex-wrap gap-4">
              {Object.entries(project.links).map(([label, url]) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-mono transition-all duration-300 hover:scale-105"
                  style={{
                    border: `1px solid ${project.color}40`,
                    color: project.color,
                    background: `${project.color}10`,
                  }}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
                  </svg>
                  {label.charAt(0).toUpperCase() + label.slice(1)}
                </a>
              ))}
            </div>
          </AnimatedSection>
        )}

        <AnimatedSection delay={0.15}>
          <div className="mb-6 flex items-center gap-3">
            <div
              className="w-1 h-6 rounded-full"
              style={{ background: project.color }}
            />
            <h2 className="text-sm font-mono uppercase tracking-[0.2em]" style={{ color: project.color }}>
              Core Features
            </h2>
          </div>
        </AnimatedSection>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 mb-12 sm:mb-16 md:mb-20">
          {project.features.map((feature, i) => (
            <AnimatedSection key={feature.title} delay={0.1 + i * 0.06}>
              <div className="relative h-full rounded-2xl overflow-hidden group">
                <div className="absolute inset-0 gradient-border" />
                <div className="absolute inset-px rounded-2xl bg-surface" />
                <div className="relative z-10 p-6 h-full flex flex-col">
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
                      style={{
                        background: `${project.color}15`,
                        color: project.color,
                        border: `1px solid ${project.color}25`,
                      }}
                    >
                      {feature.title.charAt(0)}
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-foreground">
                      {feature.title}
                    </h3>
                  </div>
                  <ul className="space-y-2 flex-1">
                    {feature.items.map((item) => (
                      <li key={item} className="flex gap-2.5 text-sm text-muted leading-relaxed">
                        <span
                          className="mt-2 w-1 h-1 rounded-full shrink-0"
                          style={{ background: project.color }}
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </AnimatedSection>
          ))}
        </div>

        <div className="section-divider mb-20" />

        <AnimatedSection delay={0.1}>
          <div className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <div
                className="w-1 h-6 rounded-full"
                style={{ background: project.color }}
              />
              <h2 className="text-sm font-mono uppercase tracking-[0.2em]" style={{ color: project.color }}>
                Technical Highlights
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {project.techHighlights.map((item, i) => (
                <AnimatedSection key={item} delay={0.05 * i} direction={i % 2 === 0 ? "left" : "right"}>
                  <div className="flex items-start gap-4 p-4 rounded-xl bg-surface/50 border border-border/50 hover:border-border transition-colors">
                    <div
                      className="mt-0.5 w-6 h-6 rounded-md flex items-center justify-center text-xs font-mono font-bold shrink-0"
                      style={{
                        background: `${project.color}12`,
                        color: `${project.color}bb`,
                        border: `1px solid ${project.color}20`,
                      }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <p className="text-sm text-foreground/80 leading-relaxed">{item}</p>
                  </div>
                </AnimatedSection>
              ))}
            </div>
          </div>
        </AnimatedSection>

        <div className="section-divider mb-20" />

        <AnimatedSection delay={0.1}>
          <div className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <div
                className="w-1 h-6 rounded-full"
                style={{ background: project.color }}
              />
              <h2 className="text-sm font-mono uppercase tracking-[0.2em]" style={{ color: project.color }}>
                Impact &amp; Results
              </h2>
            </div>
            <div className="space-y-4">
              {project.impact.map((item, i) => (
                <AnimatedSection key={item} delay={0.08 * i}>
                  <div className="flex items-center gap-5 p-5 rounded-xl glass group hover:glow-box transition-all duration-500">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
                      style={{
                        background: `linear-gradient(135deg, ${project.color}20, ${project.color}08)`,
                        border: `1px solid ${project.color}30`,
                      }}
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke={project.color}
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <p className="text-foreground/85 leading-relaxed">{item}</p>
                  </div>
                </AnimatedSection>
              ))}
            </div>
          </div>
        </AnimatedSection>

        <div className="section-divider mb-12" />

        <AnimatedSection delay={0.1}>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <Link
              href="/#projects"
              className="inline-flex items-center gap-2 text-sm font-mono text-muted hover:text-foreground transition-colors group"
            >
              <svg
                className="w-4 h-4 transition-transform group-hover:-translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 16l-4-4m0 0l4-4m-4 4h18" />
              </svg>
              All Projects
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold text-white transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(247,37,133,0.3)]"
              style={{
                background: `linear-gradient(135deg, ${project.color}, var(--accent-pink))`,
              }}
            >
              Discuss This Project
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}
