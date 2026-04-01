"use client";

import { useState, useRef, FormEvent } from "react";
import { motion } from "framer-motion";
import { siteData } from "@/lib/data";
import { AnimatedSection } from "@/components/AnimatedSection";
import emailjs from "@emailjs/browser";

const EMAILJS_SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || "";
const EMAILJS_TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || "";
const EMAILJS_PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || "";

type FormStatus = "idle" | "sending" | "sent" | "error";

export default function ContactPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [status, setStatus] = useState<FormStatus>("idle");
  const [focused, setFocused] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!formRef.current) return;

    if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 4000);
      return;
    }

    setStatus("sending");

    try {
      await emailjs.sendForm(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        formRef.current,
        EMAILJS_PUBLIC_KEY
      );
      setStatus("sent");
      setFormData({ name: "", email: "", phone: "", message: "" });
      setTimeout(() => setStatus("idle"), 5000);
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 4000);
    }
  }

  const fields = [
    { key: "name" as const, label: "Name", type: "text", required: true, fieldName: "from_name" },
    { key: "email" as const, label: "Email", type: "email", required: true, fieldName: "from_email" },
    { key: "phone" as const, label: "Phone", type: "tel", required: false, fieldName: "phone" },
  ];

  const buttonLabel: Record<FormStatus, string> = {
    idle: "Send Message",
    sending: "Sending...",
    sent: "Message Sent! \u2728",
    error: "Failed to Send \u2014 Try Again",
  };

  return (
    <section className="relative min-h-screen pt-24 sm:pt-28 md:pt-32 pb-16 sm:pb-20 md:pb-24 overflow-hidden">
      <div className="absolute top-20 right-0 w-[500px] h-[500px] aurora-blob bg-accent-pink/10" />
      <div className="absolute bottom-20 left-0 w-[400px] h-[400px] aurora-blob bg-accent-cyan/10" style={{ animationDelay: "5s" }} />
      <div className="absolute inset-0 grid-bg opacity-20" />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6">
        <AnimatedSection className="text-center mb-12 sm:mb-16 md:mb-20">
          <div className="inline-flex items-center gap-4 mb-3">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-accent-pink" />
            <p className="text-sm font-mono text-accent-pink tracking-[0.3em] uppercase">
              Let&apos;s Connect
            </p>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-accent-pink" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
            Ready to <span className="gradient-text">build</span> something
            <br className="hidden sm:block" />
            <span className="gradient-text"> great</span> together?
          </h1>
          <p className="mt-6 text-lg text-muted max-w-lg mx-auto">
            Have a project in mind or want to collaborate? Reach out and
            I&apos;ll respond within 48 hours.
          </p>
        </AnimatedSection>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-10 md:gap-12">
          <AnimatedSection direction="left">
            <div className="space-y-6">
              {[
                {
                  icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                  ),
                  label: "Email",
                  value: siteData.email,
                  href: `mailto:${siteData.email}`,
                  color: "#f72585",
                },
                {
                  icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  ),
                  label: "Phone",
                  value: siteData.phone.join(", "),
                  href: `tel:${siteData.phone[0]}`,
                  color: "#7c3aed",
                },
                {
                  icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                  ),
                  label: "Resume",
                  value: "Download CV",
                  href: siteData.cvLink,
                  color: "#06d6a0",
                },
              ].map((item, i) => (
                <motion.a
                  key={i}
                  href={item.href}
                  target={item.label === "Resume" ? "_blank" : undefined}
                  rel={item.label === "Resume" ? "noopener noreferrer" : undefined}
                  whileHover={{ y: -4, scale: 1.01 }}
                  className="group flex items-center gap-4 sm:gap-5 p-4 sm:p-5 md:p-6 rounded-2xl glass glow-box hover:glow-box-strong transition-all duration-500"
                >
                  <div
                    className="shrink-0 w-14 h-14 rounded-xl flex items-center justify-center transition-all duration-300"
                    style={{
                      background: `linear-gradient(135deg, ${item.color}20, ${item.color}05)`,
                      color: item.color,
                      boxShadow: `0 0 25px ${item.color}10`,
                    }}
                  >
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-xs font-mono uppercase tracking-[0.2em] mb-1" style={{ color: `${item.color}80` }}>
                      {item.label}
                    </p>
                    <p className="text-foreground group-hover:text-accent-light transition-colors break-all">
                      {item.value}
                    </p>
                  </div>
                </motion.a>
              ))}
            </div>
          </AnimatedSection>

          <AnimatedSection direction="right">
            <div className="relative p-5 sm:p-6 md:p-8 rounded-2xl glass glow-box">
              <div className="absolute inset-0 rounded-2xl gradient-border" />

              <form ref={formRef} onSubmit={handleSubmit} className="relative z-10 space-y-6">
                <h3 className="text-xl font-semibold mb-8 gradient-text inline-block">Send a message</h3>

                {fields.map((field) => (
                  <div key={field.key} className="relative">
                    <label
                      className={`absolute left-4 transition-all duration-300 pointer-events-none font-mono text-xs uppercase tracking-wider ${
                        focused === field.key || formData[field.key]
                          ? "-top-2.5 text-accent-pink text-[10px]"
                          : "top-4 text-muted"
                      }`}
                    >
                      {field.label}
                    </label>
                    <input
                      type={field.type}
                      name={field.fieldName}
                      value={formData[field.key]}
                      onChange={(e) =>
                        setFormData({ ...formData, [field.key]: e.target.value })
                      }
                      onFocus={() => setFocused(field.key)}
                      onBlur={() => setFocused(null)}
                      required={field.required}
                      className="w-full px-4 pt-5 pb-3 rounded-xl bg-surface/80 border border-border text-foreground focus:outline-none focus:border-accent-pink/50 focus:shadow-[0_0_20px_rgba(247,37,133,0.1)] transition-all duration-300"
                    />
                  </div>
                ))}

                <div className="relative">
                  <label
                    className={`absolute left-4 transition-all duration-300 pointer-events-none font-mono text-xs uppercase tracking-wider ${
                      focused === "message" || formData.message
                        ? "-top-2.5 text-accent-pink text-[10px]"
                        : "top-4 text-muted"
                    }`}
                  >
                    Message
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    onFocus={() => setFocused("message")}
                    onBlur={() => setFocused(null)}
                    required
                    rows={5}
                    className="w-full px-4 pt-5 pb-3 rounded-xl bg-surface/80 border border-border text-foreground focus:outline-none focus:border-accent-pink/50 focus:shadow-[0_0_20px_rgba(247,37,133,0.1)] transition-all duration-300 resize-none"
                  />
                </div>

                <motion.button
                  type="submit"
                  disabled={status === "sending"}
                  whileHover={status !== "sending" ? {
                    scale: 1.02,
                    boxShadow: "0 0 40px rgba(247,37,133,0.3), 0 0 80px rgba(124,58,237,0.2)",
                  } : {}}
                  whileTap={status !== "sending" ? { scale: 0.98 } : {}}
                  className={`relative w-full py-4 rounded-full font-semibold text-white overflow-hidden transition-opacity ${
                    status === "sending" ? "opacity-70 cursor-not-allowed" : ""
                  }`}
                >
                  <div
                    className={`absolute inset-0 bg-[length:200%_100%] animate-[shimmer_3s_linear_infinite] ${
                      status === "error"
                        ? "bg-gradient-to-r from-red-600 via-red-500 to-red-600"
                        : status === "sent"
                        ? "bg-gradient-to-r from-accent-green via-emerald-500 to-accent-green"
                        : "bg-gradient-to-r from-accent-pink via-accent to-accent-cyan"
                    }`}
                  />
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {status === "sending" && (
                      <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    )}
                    {buttonLabel[status]}
                  </span>
                </motion.button>
              </form>
            </div>
          </AnimatedSection>
        </div>
      </div>
    </section>
  );
}
