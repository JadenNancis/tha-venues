"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/ui";

export type NavItem = { href: string; label: string };

/**
 * Primary navigation with a single indicator that slides between items.
 *
 * The indicator is one element shared across links via `layoutId`, so moving
 * between sections reads as one object travelling rather than two states
 * swapping.
 */
export function HeaderNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  function isActive(href: string) {
    if (href === "/") return pathname === "/" || pathname.startsWith("/facilities");
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="flex items-center gap-0.5">
      {items.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative shrink-0 rounded-full px-3 py-1.5 text-sm transition-colors sm:px-3.5",
              active
                ? "text-accent-deep"
                : "text-ink-soft hover:text-accent-deep"
            )}
          >
            {active && (
              <motion.span
                layoutId="nav-indicator"
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-accent-soft ring-1 ring-accent/15"
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 420, damping: 34 }
                }
              />
            )}
            <span className="relative font-medium">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
