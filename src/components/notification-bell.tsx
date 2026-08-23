"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/ui";

async function fetchCount(): Promise<number> {
  try {
    const res = await fetch("/api/notifications/unread-count", {
      cache: "no-store",
    });
    if (!res.ok) return 0;
    const body = await res.json();
    return Number(body?.count ?? 0);
  } catch {
    return 0;
  }
}

export function NotificationBell({ initialCount }: { initialCount: number }) {
  const [count, setCount] = useState(initialCount);
  const [ringing, setRinging] = useState(false);
  const previous = useRef(initialCount);
  const pathname = usePathname();
  const reduce = useReducedMotion();

  // Swing the bell only when the count actually goes up, so the animation
  // means "something new arrived" rather than "a page rendered".
  useEffect(() => {
    if (count > previous.current && !reduce) {
      setRinging(true);
      const t = setTimeout(() => setRinging(false), 900);
      previous.current = count;
      return () => clearTimeout(t);
    }
    previous.current = count;
  }, [count, reduce]);

  useEffect(() => {
    let alive = true;
    void fetchCount().then((n) => {
      if (alive) setCount(n);
    });
    return () => {
      alive = false;
    };
  }, [pathname]);

  useEffect(() => {
    function onFocus() {
      void fetchCount().then(setCount);
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  return (
    <Link
      href="/notifications"
      aria-label={`Notifications${count > 0 ? `, ${count} unread` : ""}`}
      className="group relative shrink-0 rounded-full p-2 text-ink-soft transition-colors hover:bg-accent-soft hover:text-accent-deep"
    >
      <svg
        viewBox="0 0 20 20"
        className={cn(
          "h-5 w-5 origin-top transition-transform duration-300 group-hover:scale-110",
          ringing && "animate-[bell-swing_0.9s_ease-in-out]"
        )}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path
          d="M10 2.5a5.5 5.5 0 0 0-5.5 5.5c0 3.5-1.2 4.8-1.8 5.4a.8.8 0 0 0 .6 1.35h13.4a.8.8 0 0 0 .6-1.35c-.6-.6-1.8-1.9-1.8-5.4A5.5 5.5 0 0 0 10 2.5Z"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M8.2 16.5a1.9 1.9 0 0 0 3.6 0" strokeLinecap="round" />
      </svg>

      <AnimatePresence>
        {count > 0 && (
          <motion.span
            key="badge"
            initial={reduce ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 620, damping: 22 }}
            className="tnum absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white ring-2 ring-background"
          >
            {count > 99 ? "99+" : count}
            {/* Expanding ring draws the eye without a looping bounce. */}
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-danger opacity-70 animate-[pulse-ring_2.4s_var(--ease-out-soft)_infinite]"
            />
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}
