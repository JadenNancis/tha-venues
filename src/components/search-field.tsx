"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/ui";

type SearchFieldProps = {
  defaultValue?: string;
  name?: string;
  placeholder?: string;
  "aria-label"?: string;
  /** Controls the field's width; the control sizes its own height. */
  className?: string;
};

function isMac(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
}

/**
 * Self-contained search input: leading magnifier in a fixed gutter, a clear
 * button once a value is present, and — on desktop — a keyboard-shortcut hint
 * that is backed by a real binding (⌘K / Ctrl+K / "/" focuses the field).
 *
 * The icon lives in its own column so the placeholder can never crowd it; on
 * mobile the hint hides and the field becomes a full-width rounded bar.
 *
 * Clearing submits the surrounding `<form>`, so a native GET search drops the
 * query param and an `onSubmit`-based search re-runs with an empty query.
 *
 * The input is uncontrolled (seeded via `defaultValue`) so server and client
 * HTML agree on hydration; only the clear button's visibility is state.
 */
export function SearchField({
  defaultValue = "",
  name = "q",
  placeholder = "Search…",
  "aria-label": ariaLabel = "Search",
  className,
}: SearchFieldProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [hasValue, setHasValue] = useState(() => defaultValue.length > 0);
  const [apple, setApple] = useState(false);

  // Deferred platform sniff: the initial render shows "Ctrl K" so server and
  // client HTML agree on hydration, then flips to the platform label.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setApple(isMac()));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const mod = isMac() ? e.metaKey : e.ctrlKey;
      if (mod && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }
      // "/" focuses search when the user isn't already typing somewhere.
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const el = e.target as HTMLElement | null;
        const tag = el?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && !el?.isContentEditable) {
          e.preventDefault();
          inputRef.current?.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  function clear() {
    if (inputRef.current) {
      inputRef.current.value = "";
      setHasValue(false);
    }
    wrapRef.current?.closest("form")?.requestSubmit();
  }

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 flex w-12 items-center justify-center"
      >
        <svg
          viewBox="0 0 16 16"
          className="h-[18px] w-[18px] text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="7" cy="7" r="4.5" />
          <path d="m10.5 10.5 3 3" strokeLinecap="round" />
        </svg>
      </span>

      <input
        ref={inputRef}
        type="search"
        name={name}
        defaultValue={defaultValue}
        onChange={(e) => setHasValue(e.target.value.length > 0)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="field h-11 w-full rounded-[var(--radius-sm)] pl-12 pr-11 sm:pr-24"
      />

      {hasValue ? (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-sunk hover:text-ink"
        >
          <svg
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="m4 4 8 8m0-8-8 8" strokeLinecap="round" />
          </svg>
        </button>
      ) : (
        // Keyboard hint, hidden on small screens where it would crowd the bar.
        <span
          aria-hidden="true"
          className="absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center gap-1.5 sm:flex"
        >
          <span className="h-4 w-px bg-line" />
          <kbd className="tnum flex h-[22px] items-center rounded-md border border-line bg-surface-sunk px-1.5 font-mono text-[10px] font-semibold text-muted shadow-[var(--shadow-xs)]">
            {apple ? "⌘K" : "Ctrl K"}
          </kbd>
        </span>
      )}
    </div>
  );
}
