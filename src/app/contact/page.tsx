import type { Metadata } from "next";
import { siteData } from "@/lib/data";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact | Dhiraj Singh",
  description: "Get in touch with Dhiraj Singh for mobile, web and GenAI product work.",
};

export default function ContactPage() {
  return (
    <section className="relative z-10 min-h-[100svh] flex items-end px-[var(--edge)] pt-32 pb-[11vh]">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] gap-10 lg:gap-16 items-end w-full">
        <div className="max-w-[560px]">
          <h1 className="display display-xl text-ink">Get in touch<span className="period">.</span></h1>
          <p className="lede mt-5 max-w-[44ch]">A product, a feature, or a question about my work? Send a note and I&apos;ll get back to you soon.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href={`mailto:${siteData.email}`} className="pill">{siteData.email}</a>
            {siteData.phone.map((p) => <a key={p} href={`tel:${p}`} className="pill">{p}</a>)}
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
