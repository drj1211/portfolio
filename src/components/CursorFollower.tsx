"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useState, useRef } from "react";

interface TrailDot {
  id: number;
  x: number;
  y: number;
}

export function CursorFollower() {
  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const springX = useSpring(cursorX, { stiffness: 100, damping: 30 });
  const springY = useSpring(cursorY, { stiffness: 100, damping: 30 });

  const ringX = useSpring(cursorX, { stiffness: 40, damping: 25 });
  const ringY = useSpring(cursorY, { stiffness: 40, damping: 25 });

  const [visible, setVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [trail, setTrail] = useState<TrailDot[]>([]);
  const trailIdRef = useRef(0);

  useEffect(() => {
    const isTouchDevice = "ontouchstart" in window;
    if (isTouchDevice) return;

    setVisible(true);

    let lastTrailTime = 0;

    const move = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);

      const now = Date.now();
      if (now - lastTrailTime > 50) {
        lastTrailTime = now;
        trailIdRef.current++;
        setTrail((prev) => {
          const newTrail = [...prev, { id: trailIdRef.current, x: e.clientX, y: e.clientY }];
          return newTrail.slice(-4);
        });
      }
    };

    const handleOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("a, button, [role='button'], input, textarea, [data-hover]")) {
        setIsHovering(true);
      }
    };

    const handleOut = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("a, button, [role='button'], input, textarea, [data-hover]")) {
        setIsHovering(false);
      }
    };

    window.addEventListener("mousemove", move);
    document.addEventListener("mouseover", handleOver);
    document.addEventListener("mouseout", handleOut);
    return () => {
      window.removeEventListener("mousemove", move);
      document.removeEventListener("mouseover", handleOver);
      document.removeEventListener("mouseout", handleOut);
    };
  }, [cursorX, cursorY]);

  useEffect(() => {
    if (trail.length === 0) return;
    const timeout = setTimeout(() => {
      setTrail((prev) => prev.slice(1));
    }, 200);
    return () => clearTimeout(timeout);
  }, [trail]);

  if (!visible) return null;

  return (
    <>
      {trail.map((dot, i) => (
        <motion.div
          key={dot.id}
          className="pointer-events-none fixed top-0 left-0 z-[9998] hidden md:block"
          initial={{ opacity: 0.6, scale: 1 }}
          animate={{ opacity: 0, scale: 0.3 }}
          transition={{ duration: 0.4 }}
          style={{ x: dot.x - 3, y: dot.y - 3 }}
        >
          <div
            className="w-1.5 h-1.5 rounded-full"
            style={{
              background: ["#f72585", "#7c3aed", "#06d6a0", "#fb8500"][i % 4],
              boxShadow: `0 0 6px ${["#f72585", "#7c3aed", "#06d6a0", "#fb8500"][i % 4]}`,
            }}
          />
        </motion.div>
      ))}

      <motion.div
        className="pointer-events-none fixed top-0 left-0 z-[9999] hidden md:block"
        style={{ x: ringX, y: ringY }}
      >
        <motion.div
          className="relative -translate-x-1/2 -translate-y-1/2"
          animate={{
            width: isHovering ? 48 : 28,
            height: isHovering ? 48 : 28,
            borderColor: isHovering ? "rgba(247,37,133,0.5)" : "rgba(124,58,237,0.2)",
          }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          style={{
            borderRadius: "50%",
            border: "1px solid",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isHovering && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.15 }}
              exit={{ scale: 0, opacity: 0 }}
              className="absolute inset-0 rounded-full bg-accent-pink"
            />
          )}
        </motion.div>
      </motion.div>

      <motion.div
        className="pointer-events-none fixed top-0 left-0 z-[9999] hidden md:block"
        style={{ x: springX, y: springY }}
      >
        <div className="relative -translate-x-1/2 -translate-y-1/2">
          <motion.div
            animate={{
              width: isHovering ? 8 : 5,
              height: isHovering ? 8 : 5,
            }}
            transition={{ duration: 0.2 }}
            className="rounded-full bg-gradient-to-r from-accent-pink to-accent-cyan opacity-50 blur-[2px]"
          />
        </div>
      </motion.div>
    </>
  );
}
