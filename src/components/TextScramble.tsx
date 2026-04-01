"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { motion, useInView } from "framer-motion";

const CHARS = "!@#$%^&*()_+-=[]{}|;:,.<>?/~`ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

interface Props {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "span";
  delay?: number;
  speed?: number;
  children?: React.ReactNode;
}

export function TextScramble({
  text,
  className = "",
  as: Tag = "span",
  delay = 0,
  speed = 25,
}: Props) {
  const ref = useRef<HTMLElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const [chars, setChars] = useState<{ char: string; isResolved: boolean }[]>(
    text.split("").map((c) => ({ char: c, isResolved: true }))
  );
  const [started, setStarted] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const scramble = useCallback(() => {
    let iteration = 0;
    const maxIterations = text.length;
    setIsComplete(false);

    const interval = setInterval(() => {
      const resolved = Math.floor(iteration);
      setChars(
        text.split("").map((char, i) => {
          if (char === " ") return { char: " ", isResolved: true };
          if (i < resolved) return { char: text[i], isResolved: true };
          return {
            char: CHARS[Math.floor(Math.random() * CHARS.length)],
            isResolved: false,
          };
        })
      );

      iteration += 1 / 3;

      if (iteration >= maxIterations) {
        setChars(
          text.split("").map((c) => ({ char: c, isResolved: true }))
        );
        setIsComplete(true);
        clearInterval(interval);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  useEffect(() => {
    if (!isInView || started) return;
    setStarted(true);

    const timeout = setTimeout(() => {
      scramble();
    }, delay);

    return () => clearTimeout(timeout);
  }, [isInView, started, delay, scramble]);

  return (
    <Tag ref={ref as React.Ref<HTMLHeadingElement>} className={className}>
      {chars.map((c, i) => (
        <motion.span
          key={i}
          initial={false}
          animate={{
            y: !c.isResolved ? [0, -3, 0] : 0,
            opacity: c.isResolved ? 1 : [0.4, 1, 0.4],
            scale: c.isResolved ? 1 : [0.95, 1.05, 0.95],
          }}
          transition={
            !c.isResolved
              ? {
                  duration: 0.15,
                  repeat: Infinity,
                  ease: "easeInOut" as const,
                }
              : {
                  duration: 0.3,
                  ease: "easeOut" as const,
                }
          }
          style={{
            display: c.char === " " ? "inline" : "inline-block",
            textShadow: !c.isResolved
              ? "0 0 8px rgba(247,37,133,0.6), 0 0 20px rgba(124,58,237,0.3)"
              : isComplete
              ? "none"
              : "0 0 4px rgba(124,58,237,0.2)",
          }}
        >
          {c.char}
        </motion.span>
      ))}
    </Tag>
  );
}
