"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/ui";

/**
 * Interactive motion pieces shared across the portal.
 *
 * Page entrances and scroll reveals are handled in CSS (see `.reveal-scroll`
 * in globals.css) so they cost no JavaScript. What lives here is the work CSS
 * can't do: pointer-tracked springs, value animation and one-shot effects.
 *
 * Every component checks `useReducedMotion` and degrades to a static render.
 */

/**
 * Pointer-tracked 3D tilt with a specular highlight that follows the cursor.
 * Used for the venue cards on the browse grid.
 */
export function TiltCard({
  children,
  className,
  maxTilt = 5,
  glare = true,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  // Normalised pointer position within the card (0..1 on both axes).
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);

  const spring = { stiffness: 260, damping: 26, mass: 0.4 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);

  const rotateY = useTransform(sx, [0, 1], [-maxTilt, maxTilt]);
  const rotateX = useTransform(sy, [0, 1], [maxTilt, -maxTilt]);
  const glareX = useTransform(sx, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(sy, [0, 1], ["0%", "100%"]);
  const glareBg = useMotionTemplate`radial-gradient(420px circle at ${glareX} ${glareY}, rgba(255,255,255,0.5), transparent 45%)`;

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width);
    py.set((e.clientY - rect.top) / rect.height);
  }

  function reset() {
    px.set(0.5);
    py.set(0.5);
  }

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      className={cn("relative", className)}
    >
      {children}
      {glare && (
        <motion.span
          aria-hidden="true"
          style={{ background: glareBg }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover:opacity-100"
        />
      )}
    </motion.div>
  );
}

/**
 * Counts a number up when it scrolls into view.
 *
 * Props are all primitives rather than a `format` callback, so this can be
 * rendered directly from a Server Component.
 */
export function CountUp({
  value,
  duration = 1.4,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
}: {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    if (reduce || !inView) return;
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: setAnimated,
    });
    return () => controls.stop();
  }, [inView, value, duration, reduce]);

  // Derived rather than stored, so the reduced-motion path never has to write
  // state from an effect.
  const current = reduce ? value : animated;
  const text = current.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span ref={ref} className={cn("tnum", className)}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
}

const BURST_COLORS = [
  "#0d6b4e",
  "#1fa3ad",
  "#d98e1f",
  "#d4593f",
  "#6d4a8f",
  "#14a06f",
];

/**
 * One-shot celebration burst. Rendered on the booking detail page the first
 * time a request is submitted — the single most rewarding moment in the app.
 */
export function SuccessBurst({ pieces = 44 }: { pieces?: number }) {
  const reduce = useReducedMotion();
  const [shards] = useState(() =>
    Array.from({ length: pieces }, (_, i) => {
      const angle = (i / pieces) * Math.PI * 2 + Math.random() * 0.4;
      const distance = 130 + Math.random() * 190;
      return {
        id: i,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance * 0.72 - 40,
        rotate: Math.random() * 720 - 360,
        scale: 0.6 + Math.random() * 0.9,
        color: BURST_COLORS[i % BURST_COLORS.length],
        delay: Math.random() * 0.12,
        round: i % 3 === 0,
      };
    })
  );

  if (reduce) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-0 z-10 h-0 w-0"
    >
      {shards.map((s) => (
        <motion.span
          key={s.id}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0, rotate: 0 }}
          animate={{
            x: s.x,
            y: [0, s.y, s.y + 190],
            opacity: [1, 1, 0],
            scale: [0, s.scale, s.scale * 0.85],
            rotate: s.rotate,
          }}
          transition={{
            duration: 1.9,
            delay: s.delay,
            ease: [0.16, 1, 0.3, 1],
            times: [0, 0.42, 1],
          }}
          style={{
            background: s.color,
            borderRadius: s.round ? "999px" : "2px",
          }}
          className={cn("absolute block", s.round ? "h-2 w-2" : "h-3 w-1.5")}
        />
      ))}
    </div>
  );
}

/**
 * Springy height/opacity collapse for disclosure panels.
 * Wraps the `AnimatePresence` boilerplate that was inlined in the admin queue.
 */
export function Collapse({
  open,
  children,
  className,
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();

  if (reduce) {
    return open ? <div className={className}>{children}</div> : null;
  }

  return (
    <motion.div
      initial={false}
      animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className={cn("overflow-hidden", className)}
      aria-hidden={!open}
    >
      {children}
    </motion.div>
  );
}
