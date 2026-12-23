"use client";

import { FormEvent, useRef, useState } from "react";
import emailjs from "@emailjs/browser";

const SERVICE = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || "";
const TEMPLATE = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || "";
const KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || "";

type Status = "idle" | "sending" | "sent" | "error";

const labels: Record<Status, string> = {
  idle: "Send message",
  sending: "Sending…",
  sent: "Sent, talk soon",
  error: "Could not send, try email",
};

export function ContactForm({ compact = false, dialog = false }: { compact?: boolean; dialog?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!ref.current) return;
    if (!SERVICE || !TEMPLATE || !KEY) {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 4000);
      return;
    }
    setStatus("sending");
    try {
      await emailjs.sendForm(SERVICE, TEMPLATE, ref.current, KEY);
      setStatus("sent");
      ref.current.reset();
      setTimeout(() => setStatus("idle"), 5000);
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 4000);
    }
  }

  if (dialog) {
    return (
      <form ref={ref} onSubmit={onSubmit}>
        <h2 id="message-title">Get in touch</h2>
        <label>Your name<input name="from_name" required maxLength={80} autoComplete="name" /></label>
        <label>Email<input name="from_email" type="email" required maxLength={254} autoComplete="email" /></label>
        <label>Message<textarea name="message" required rows={5} maxLength={2500} /></label>
        <button type="submit" disabled={status === "sending"}>{labels[status]} ↗</button>
        <output role="status">{status === "error" ? "Email sending isn't configured here, use the address on the page." : status === "sent" ? "Thanks, I'll reply soon." : ""}</output>
      </form>
    );
  }

  return (
    <form ref={ref} onSubmit={onSubmit} className={`grid sm:grid-cols-2 ${compact ? "gap-3" : "gap-5"}`}>
      <label className="block">
        <span className="block mb-2 text-sm text-soft">Full name</span>
        <input name="from_name" required className="field" autoComplete="name" />
      </label>
      <label className="block">
        <span className="block mb-2 text-sm text-soft">Email address</span>
        <input name="from_email" type="email" required className="field" autoComplete="email" />
      </label>
      {!compact && (
        <label className="block sm:col-span-2">
          <span className="block mb-2 text-sm text-soft">Phone <span className="text-muted">(optional)</span></span>
          <input name="phone" type="tel" className="field" autoComplete="tel" />
        </label>
      )}
      <label className="block sm:col-span-2">
        <span className="block mb-2 text-sm text-soft">What are you building?</span>
        <textarea name="message" required rows={compact ? 3 : 5} className="field resize-y" />
      </label>
      <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={status === "sending"} className="pill pill-solid disabled:opacity-60" aria-live="polite">
          {labels[status]}
        </button>
        {status === "error" && (
          <span className="text-sm text-warm">Email sending isn&apos;t configured, use the address on the left.</span>
        )}
      </div>
    </form>
  );
}
