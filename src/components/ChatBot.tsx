"use client";

import { useState, useRef, useEffect, useCallback, FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { siteData } from "@/lib/data";

interface Message {
  id: number;
  text: string;
  sender: "user" | "bot";
  timestamp: Date;
}

function buildKnowledgeBase() {
  const d = siteData;

  const skillsList = d.skills.join(", ");

  const experienceList = d.experience
    .map(
      (e) =>
        `${e.role} at ${e.company} (${e.period})${e.isCurrent ? " — Current" : ""}`
    )
    .join("\n• ");

  const projectSummaries = d.projects
    .map((p) => `${p.title} — ${p.subtitle} (${p.platform})`)
    .join("\n• ");

  const expertiseList = d.expertise.map((e) => e.title).join(", ");

  return { skillsList, experienceList, projectSummaries, expertiseList };
}

const kb = buildKnowledgeBase();

interface MatchRule {
  keywords: string[];
  response: string;
  matchAll?: boolean;
}

const rules: MatchRule[] = [
  {
    keywords: ["hi", "hello", "hey", "hola", "greetings", "sup", "yo"],
    response: `Hey there! 👋 I'm Dhiraj's virtual assistant. I can tell you about his skills, experience, projects, or how to get in touch. What would you like to know?`,
  },
  {
    keywords: ["who is", "who are", "about dhiraj", "about him", "about yourself", "tell me about", "introduction", "introduce"],
    response: `**${siteData.name}** — ${siteData.title}\n\n${siteData.summary[0]}\n\n**Quick Stats:**\n🏆 ${siteData.stats[0].value}+ Years of Experience\n📱 ${siteData.stats[1].value}+ Applications Built\n🚀 ${siteData.stats[2].value}+ Live Apps\n\nAsk me about his skills, projects, experience, or contact info!`,
  },
  {
    keywords: ["experience", "work history", "job", "career", "company", "companies", "worked at", "employment"],
    response: `**Work Experience (${siteData.stats[0].value}+ years):**\n\n• ${kb.experienceList}\n\n${siteData.summary[0]}\n\nWant to know about a specific role or project?`,
  },
  {
    keywords: ["current role", "current job", "currently working", "present job", "where do you work", "working now", "right now"],
    response: `Currently, Dhiraj is working as a **${siteData.experience[0].role}** at **${siteData.experience[0].company}** (${siteData.experience[0].period}).\n\n${siteData.summary[1]}`,
  },
  {
    keywords: ["antino", "antino labs"],
    response: `Dhiraj is currently a **${siteData.experience[0].role}** at **${siteData.experience[0].company}** (${siteData.experience[0].period}). This is his current role where he works across the full stack — Flutter and Kotlin on mobile, React on web, Node.js and FastAPI on the backend — and builds GenAI-backed features into client products.`,
  },
  {
    keywords: ["nsight", "consulting group"],
    response: `Dhiraj worked as **${siteData.experience[1].role}** at **${siteData.experience[1].company}** (${siteData.experience[1].period}), leading end-to-end development of Flutter apps for iOS, Android, and web.`,
  },
  {
    keywords: ["oodles", "oodles technology"],
    response: `Dhiraj worked as **${siteData.experience[2].role}** at **${siteData.experience[2].company}** (${siteData.experience[2].period}).`,
  },
  {
    keywords: ["key software"],
    response: `Dhiraj worked as **${siteData.experience[3].role}** at **${siteData.experience[3].company}** (${siteData.experience[3].period}).`,
  },
  {
    keywords: ["skill", "technology", "technologies", "tech stack", "languages", "frameworks", "tools", "proficient", "what do you know"],
    response: `**Technical Skills:**\n\n${skillsList()}\n\nHis core strengths are in **Flutter, React, Next.js, Node.js, FastAPI & GenAI integration** with expertise in Clean Architecture and scalable systems.`,
  },
  {
    keywords: ["react", "next.js", "nextjs", "frontend", "web development"],
    response: `Dhiraj has deep expertise in **React & Next.js** for web development, combined with **TypeScript** and **Tailwind CSS**.\n\n${siteData.summary[2]}\n\nProjects like **Casa Carigar** (Flutter Web) showcase his web development skills.\n\n👉 [View Casa Carigar](/projects/casa-carigar)`,
  },
  {
    keywords: ["flutter", "dart", "mobile development", "android", "ios", "cross-platform"],
    response: `Flutter is one of Dhiraj's strongest suits! He has built multiple production apps:\n\n• **AAP Ka App** — Community Engagement (Android & iOS)\n• **Kuberha** — Retail Billing Automation (Android & iOS)\n• **CrystalEyes** — Crystal Identification (Android)\n• **Shoorah** — Mental Health Platform (Android, iOS & Web)\n• **My Mandi** — Hyperlocal Commerce (Android, iOS & Web)\n\nHe uses **BLoC, Provider, and GetX** for state management with **Clean Architecture**.\n\n${siteData.summary[3]}`,
  },
  {
    keywords: ["kotlin", "native android"],
    response: `Dhiraj has experience with **Kotlin** for native Android development. Combined with his Flutter expertise, he can build both cross-platform and native mobile solutions.`,
  },
  {
    keywords: ["python", "backend", "server side"],
    response: `Dhiraj works with **Python** and **Node.js** for backend development.\n\n${siteData.summary[3]}`,
  },
  {
    keywords: ["node.js", "nodejs", "fastapi", "odoo", "rest api", "firebase"],
    response: `On the backend, Dhiraj works with **Node.js**, **FastAPI**, **Python**, **Odoo (ERP)**, **REST APIs**, and **Firebase**.\n\n${siteData.summary[3]}`,
  },
  {
    keywords: ["genai", "gen ai", "llm", "rag", "qdrant", "gemini", "ai integration", "voice", "vision"],
    response: `Dhiraj has hands-on **GenAI** experience:\n\n• **LLM integration** — LLM-driven voice and vision pipelines in production apps\n• **RAG** with **Qdrant** (vector DB)\n• **ASR & OCR** for voice- and image-based workflows\n• **Gemini API** integrations\n\nHe's built AI features like voice-driven billing (**Kuberha**), AI chat & image generation (**Casa Carigar**), and AI-powered therapy (**Shoorah**).`,
  },
  {
    keywords: ["project list", "projects", "portfolio", "what has he built", "developed", "show projects", "all projects"],
    response: `**Projects (${siteData.stats[1].value}+ built, ${siteData.stats[2].value}+ live):**\n\n• ${kb.projectSummaries}\n\nWant details about any specific project? Just ask by name!`,
  },
  {
    keywords: ["aap ka app", "aap ka", "volunteer management", "community engagement"],
    response: buildProjectResponse("aap-ka-app"),
  },
  {
    keywords: ["kuberha", "billing", "retail automation", "inventory management", "barcode"],
    response: buildProjectResponse("kuberha"),
  },
  {
    keywords: ["casa carigar", "casa", "carigar", "craft platform", "artisan"],
    response: buildProjectResponse("casa-carigar"),
  },
  {
    keywords: ["crystaleyes", "crystal eyes", "crystal identification"],
    response: buildProjectResponse("crystaleyes"),
  },
  {
    keywords: ["shoorah", "mental health", "wellbeing platform", "wellness", "therapy"],
    response: buildProjectResponse("shoorah"),
  },
  {
    keywords: ["mymandi", "my mandi", "hyperlocal", "kirana", "commerce platform"],
    response: buildProjectResponse("mymandi"),
  },
  {
    keywords: ["expertise", "specialize", "specialization", "area of expertise", "what does he do"],
    response: `**Areas of Expertise:** ${kb.expertiseList}\n\n${siteData.summary[1]}\n\n${siteData.summary[2]}`,
  },
  {
    keywords: ["contact", "email", "reach", "hire", "connect", "get in touch", "phone", "book a call"],
    response: `**Get in Touch:**\n\n📧 Email: ${siteData.email}\n📱 Phone: ${siteData.phone.join(", ")}\n📄 CV: [Download Resume](${siteData.cvLink})\n\nYou can also visit the [Contact Page](/contact) to send a message directly!`,
  },
  {
    keywords: ["cv", "resume", "download cv", "download resume"],
    response: `You can download Dhiraj's CV here:\n📄 [Download Resume](${siteData.cvLink})\n\nIt covers his full experience, skills, and project portfolio.`,
  },
  {
    keywords: ["stats", "numbers", "achievements", "how many apps", "how many projects", "how many years", "how many applications", "how many live"],
    response: `**Quick Stats:**\n\n🏆 ${siteData.stats[0].value}+ Years of Experience\n📱 ${siteData.stats[1].value}+ Applications Built\n🚀 ${siteData.stats[2].value}+ Live Apps in Production`,
  },
  {
    keywords: ["testimonial", "review", "feedback", "what people say", "client review"],
    response: siteData.testimonials
      .map((t) => `💬 *"${t.text}"*\n— ${t.author}`)
      .join("\n\n"),
  },
  {
    keywords: ["architecture", "clean architecture", "design pattern", "approach", "methodology", "agile"],
    response: `Dhiraj follows **Clean Architecture** principles across all projects.\n\n${siteData.summary[6]}\n\n• BLoC / Provider / GetX for state management\n• CI/CD pipelines for continuous delivery\n• Agile methodology with cross-functional teams\n• Unit and integration testing for code quality`,
  },
  {
    keywords: ["summary", "overview", "brief", "short intro"],
    response: siteData.summary.map((s, i) => `${i + 1}. ${s}`).join("\n\n"),
  },
  {
    keywords: ["mentoring", "mentor", "leadership", "lead", "team"],
    response: `${siteData.summary[5]}\n\n${siteData.summary[4]}\n\n${siteData.summary[7]}`,
  },
  {
    keywords: ["ci/cd", "cicd", "testing", "deployment", "devops"],
    response: `${siteData.summary[6]}`,
  },
  {
    keywords: ["client", "consulting", "requirement", "solution architect"],
    response: `${siteData.summary[7]}`,
  },
  {
    keywords: ["thanks", "thank you", "helpful", "awesome", "nice", "cool"],
    response: `You're welcome! 😊 If you have any more questions about Dhiraj's work, feel free to ask.\n\nYou can also [get in touch](/contact) to discuss a project!\n\n📧 ${siteData.email}\n📱 ${siteData.phone[0]}`,
  },
  {
    keywords: ["what can you", "help me", "how can you", "what do you do"],
    response: `I can help you with:\n\n• 🧑‍💻 Dhiraj's background & experience\n• 🛠️ Technical skills & stack\n• 📱 Project details & case studies\n• 📧 Contact information\n• 📄 Resume download\n• ⭐ Testimonials & reviews\n\nJust ask away!`,
  },
  {
    keywords: ["bye", "goodbye", "see you", "later"],
    response: `Goodbye! 👋 Feel free to come back anytime.\n\nIf you'd like to work with Dhiraj:\n📧 ${siteData.email}\n📱 ${siteData.phone[0]}\n\n[Visit Contact Page](/contact)`,
  },
];

function buildProjectResponse(slug: string): string {
  const p = siteData.projects.find((proj) => proj.slug === slug);
  if (!p) return "Project not found.";

  const features = p.features.map((f) => f.title).join(", ");
  const linksStr =
    "links" in p && p.links
      ? `\n🔗 ${Object.entries(p.links)
          .map(([k, v]) => `[${k}](${v})`)
          .join(" | ")}`
      : "";

  return `**${p.title}** — ${p.subtitle}\n\n📅 ${p.date} · ${p.platform} · ${p.category}\n\n${p.description.slice(0, 200)}...\n\n**Key Features:** ${features}${linksStr}\n\n👉 [View full case study](/projects/${p.slug})`;
}

function skillsList(): string {
  const groups: Record<string, string[]> = {
    "Frontend": ["React", "Next.js", "TypeScript", "Tailwind CSS"],
    "Mobile": ["Flutter", "Dart", "Kotlin", "Swift", "Bluetooth BLE", "WebRTC", "WebSocket"],
    "Backend": ["Node.js", "FastAPI", "Python", "Odoo (ERP)"],
    "GenAI": ["LLM Integration", "RAG", "Qdrant", "ASR", "OCR", "Gemini API"],
    "Data / Services": ["MySQL", "MongoDB", "Firebase", "REST APIs"],
    "State Mgmt": ["BLoC", "Provider", "GetX"],
    "Practices": ["Clean Architecture", "CI/CD", "Git", "Agile"],
  };
  return Object.entries(groups)
    .map(([cat, skills]) => `**${cat}:** ${skills.join(", ")}`)
    .join("\n");
}

function findResponse(input: string): string {
  const lower = input.toLowerCase().trim();

  if (lower.length < 2) {
    return NOT_AVAILABLE_RESPONSE;
  }

  for (const p of siteData.projects) {
    if (lower.includes(p.title.toLowerCase()) || lower.includes(p.slug.replace(/-/g, " "))) {
      return buildProjectResponse(p.slug);
    }
  }

  let bestScore = 0;
  let bestResponse = "";

  for (const rule of rules) {
    const hits = rule.keywords.filter((kw) => lower.includes(kw));
    if (rule.matchAll && hits.length < rule.keywords.length) continue;
    if (hits.length === 0) continue;

    const score = hits.reduce((s, kw) => s + kw.length * kw.length, 0);
    if (score > bestScore) {
      bestScore = score;
      bestResponse = rule.response;
    }
  }

  if (bestResponse && bestScore >= 4) return bestResponse;

  return NOT_AVAILABLE_RESPONSE;
}

const NOT_AVAILABLE_RESPONSE = `Sorry, I don't have this information available.\n\nPlease contact Dhiraj directly for more details:\n\n📧 Email: ${siteData.email}\n📱 Phone: ${siteData.phone[0]}\n\n[Visit Contact Page](/contact)`;

const suggestions = [
  "Who is Dhiraj?",
  "Skills & Tech Stack",
  "Work Experience",
  "Projects",
  "Contact Info",
  "Download CV",
];

function renderMarkdown(text: string) {
  const parts: React.ReactNode[] = [];
  const lines = text.split("\n");

  lines.forEach((line, li) => {
    const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\((.+?)\))/g;
    let lastIdx = 0;
    let match;
    const lineNodes: React.ReactNode[] = [];
    let keyIdx = 0;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIdx) {
        lineNodes.push(line.slice(lastIdx, match.index));
      }

      if (match[2]) {
        /* bold */
        lineNodes.push(
          <strong key={`${li}-${keyIdx++}`} className="font-semibold text-foreground">
            {match[2]}
          </strong>
        );
      } else if (match[3]) {
        /* italic */
        lineNodes.push(
          <em key={`${li}-${keyIdx++}`} className="italic">
            {match[3]}
          </em>
        );
      } else if (match[4] && match[5]) {
        /* link */
        lineNodes.push(
          <a
            key={`${li}-${keyIdx++}`}
            href={match[5]}
            target={match[5].startsWith("http") ? "_blank" : undefined}
            rel={match[5].startsWith("http") ? "noopener noreferrer" : undefined}
            className="text-accent underline underline-offset-2 hover:text-accent-light transition-colors"
          >
            {match[4]}
          </a>
        );
      }
      lastIdx = match.index + match[0].length;
    }

    if (lastIdx < line.length) lineNodes.push(line.slice(lastIdx));

    parts.push(<span key={`line-${li}`}>{lineNodes}</span>);
    if (li < lines.length - 1) parts.push(<br key={`br-${li}`} />);
  });

  return parts;
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full bg-accent-light/50"
          animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }}
        />
      ))}
    </div>
  );
}

export function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const msgIdRef = useRef(0);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 400);
    }
  }, [isOpen]);

  const handleOpen = useCallback(() => {
    setIsOpen(true);
    if (!hasInteracted) {
      setHasInteracted(true);
      const greeting: Message = {
        id: ++msgIdRef.current,
        text: `Hi! 👋 I'm Dhiraj's virtual assistant. Ask me anything about his skills, projects, experience, or how to get in touch!`,
        sender: "bot",
        timestamp: new Date(),
      };
      setMessages([greeting]);
    }
  }, [hasInteracted]);

  const handleSend = useCallback(
    async (text?: string) => {
      const msgText = (text || input).trim();
      if (!msgText) return;

      const userMsg: Message = {
        id: ++msgIdRef.current,
        text: msgText,
        sender: "user",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsTyping(true);

      try {
        const historyPayload = messages
          .filter((m) => m.sender === "user" || messages.indexOf(m) > 0)
          .map((m) => ({
            text: m.text,
            sender: m.sender,
          }));

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: msgText, history: historyPayload }),
        });

        const data = await res.json();
        const responseText = data.response ?? findResponse(msgText);
        const botMsg: Message = {
          id: ++msgIdRef.current,
          text: responseText,
          sender: "bot",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
      } catch {
        const fallback = findResponse(msgText);
        const botMsg: Message = {
          id: ++msgIdRef.current,
          text: fallback,
          sender: "bot",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
      } finally {
        setIsTyping(false);
      }
    },
    [input, messages]
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    handleSend();
  }

  useEffect(() => {
    const onOpen = () => { if (!isOpen) handleOpen(); };
    const onToggle = () => { if (isOpen) setIsOpen(false); else handleOpen(); };
    const onClose = () => setIsOpen(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && isOpen && !document.querySelector("dialog[open]")) setIsOpen(false); };
    window.addEventListener("open-chat", onOpen);
    window.addEventListener("toggle-chat", onToggle);
    window.addEventListener("close-chat", onClose);
    document.addEventListener("keydown", onKey);
    document.body.classList.toggle("chat-open", isOpen);
    return () => {
      window.removeEventListener("open-chat", onOpen);
      window.removeEventListener("toggle-chat", onToggle);
      window.removeEventListener("close-chat", onClose);
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <>
      <motion.button
        onClick={() => (isOpen ? setIsOpen(false) : handleOpen())}
        className="fixed z-[9990] md:hidden round"
        style={{ left: "var(--edge)", bottom: "max(12px, env(safe-area-inset-bottom))", width: 44, height: 44 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label={isOpen ? "Close chat" : "Open chat"}
      >
        {isOpen ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <span className="text-[11px] font-semibold">AI</span>
        )}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="chat-panel fixed z-[9989] w-[calc(100vw-1.5rem)] sm:w-[400px] max-h-[70vh] sm:max-h-[550px] rounded-2xl overflow-hidden flex flex-col border border-line"
            data-lenis-prevent
            style={{
              background: "var(--glass-strong-bg)",
              boxShadow:
                "0 30px 80px -20px rgba(0,0,0,0.45)",
              backdropFilter: "blur(24px) saturate(1.5)",
              WebkitBackdropFilter: "blur(24px) saturate(1.5)",
            }}
          >
            <div className="relative px-5 py-4 border-b border-border/30 shrink-0">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "var(--accent-dim)",
                }}
              />
              <div className="relative flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent text-accent-ink flex items-center justify-center font-bold text-sm shrink-0">
                  DS
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground text-sm truncate">
                    {siteData.name}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-accent-green animate-pulse" />
                    <span className="text-xs text-accent-green font-mono">Online</span>
                  </div>
                </div>
                <button type="button" className="chat-close" aria-label="Close chat" onClick={() => setIsOpen(false)}>×</button>
              </div>
            </div>

            <div
              ref={scrollRef}
              data-lenis-prevent
              className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0 scrollbar-thin"
              style={{ maxHeight: "calc(70vh - 160px)" }}
            >
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`relative max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-accent text-accent-ink rounded-br-md"
                        : "bg-surface/80 text-foreground/90 border border-border/30 rounded-bl-md"
                    }`}
                  >
                    {msg.sender === "bot" ? renderMarkdown(msg.text) : msg.text}
                  </div>
                </motion.div>
              ))}

              {isTyping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-surface/80 border border-border/30 rounded-2xl rounded-bl-md">
                    <TypingIndicator />
                  </div>
                </motion.div>
              )}
            </div>

            {messages.length <= 2 && (
              <div className="px-4 pb-2 flex flex-wrap gap-1.5 shrink-0">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSend(s)}
                    className="px-3 py-1.5 text-xs font-mono rounded-full border border-accent/20 text-accent-light/70 hover:text-foreground hover:border-accent/40 hover:bg-accent/5 transition-all duration-200 cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="px-4 py-3 border-t border-border/30 shrink-0 flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about skills, projects..."
                className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-surface/60 border border-border/30 text-foreground text-sm placeholder:text-muted/50 focus:outline-none focus:border-accent/40 transition-colors"
              />
              <motion.button
                type="submit"
                disabled={!input.trim()}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 disabled:opacity-30 cursor-pointer"
                style={{
                  background: input.trim() ? "var(--accent)" : "var(--accent-dim)",
                  color: input.trim() ? "var(--accent-ink)" : "var(--accent)",
                }}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
                  />
                </svg>
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
