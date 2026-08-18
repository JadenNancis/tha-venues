"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function AdminSearch() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(params.toString());
    if (q.trim()) next.set("q", q.trim());
    else next.delete("q");
    router.push(`/admin?${next.toString()}`);
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search reference, event, applicant…"
        className="w-64 rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-accent"
      />
      <button
        type="submit"
        className="rounded-[var(--radius-sm)] border border-line px-4 py-2 text-sm font-medium text-ink-soft transition-colors hover:border-accent hover:text-accent-deep"
      >
        Search
      </button>
    </form>
  );
}
