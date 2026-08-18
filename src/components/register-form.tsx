"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, phone: phone || undefined }),
    });
    const body = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) {
      setError(body?.message ?? "Registration failed. Try again.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      {error && (
        <p className="rounded-[var(--radius)] border border-danger/30 bg-red-bg px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <label className="block">
        <span className="text-sm font-medium text-ink-soft">Full name</span>
        <input
          type="text"
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink-soft">Email</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink-soft">Phone (optional)</span>
        <input
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink-soft">Password</span>
        <input
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
        />
        <span className="mt-1 block text-xs text-muted">At least 8 characters.</span>
      </label>
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-[var(--radius-sm)] bg-accent px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
