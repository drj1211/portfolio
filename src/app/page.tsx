import { Hero } from "@/components/Hero";
import { Experience } from "@/components/Experience";
import { Timeline } from "@/components/Timeline";
import { Expertise } from "@/components/Expertise";
import { Projects } from "@/components/Projects";
import { Stats } from "@/components/Stats";
import { Testimonials } from "@/components/Testimonials";

export default function Home() {
  return (
    <>
      <Hero />
      <Experience />
      <Timeline />
      <Expertise />
      <Projects />
      <Stats />
      <Testimonials />
    </>
  );
}
