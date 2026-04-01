"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Sparkle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  rotation: number;
}

const COLORS = ["#f72585", "#7c3aed", "#06d6a0", "#fb8500", "#a78bfa", "#eee8ff"];

function SparkleShape({ size, color, rotation }: { size: number; color: string; rotation: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      <path d="M12 0L14.59 8.41L23 11L14.59 13.59L12 22L9.41 13.59L1 11L9.41 8.41L12 0Z" />
    </svg>
  );
}

interface Props {
  density?: number;
  className?: string;
}

export function SparkleEffect({ density = 5, className = "" }: Props) {
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);

  const createSparkle = useCallback((): Sparkle => {
    return {
      id: Date.now() + Math.random(),
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 10 + 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rotation: Math.random() * 360,
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setSparkles((prev) => {
        const now = Date.now();
        const filtered = prev.filter((s) => now - s.id < 1500);
        if (filtered.length < density) {
          return [...filtered, createSparkle()];
        }
        return filtered;
      });
    }, 300);

    return () => clearInterval(interval);
  }, [density, createSparkle]);

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <AnimatePresence>
        {sparkles.map((sparkle) => (
          <motion.div
            key={sparkle.id}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="absolute"
            style={{
              left: `${sparkle.x}%`,
              top: `${sparkle.y}%`,
              filter: `drop-shadow(0 0 4px ${sparkle.color})`,
            }}
          >
            <SparkleShape size={sparkle.size} color={sparkle.color} rotation={sparkle.rotation} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
