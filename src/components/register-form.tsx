"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export function RegisterForm() {
  const router = useRouter();
  const reduce = useReducedMotion();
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

  // Simple strength read-out: enough signal to be useful, no library needed.
  const strength = [
    password.length >= 8,
    password.length >= 12,
    /[^a-zA-Z0-9]/.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password)),
  ].filter(Boolean).length;

  return (
    <form onSubmit={submit} className="mt-7 space-y-4">
      <AnimatePresence>
        {error && (
          <motion.p
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? undefined : { opacity: 0, height: 0 }}
            className="banner banner-danger overflow-hidden"
            role="alert"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      <label className="block">
        <span className="field-label">Full name</span>
        <input
          type="text"
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="field mt-1.5"
        />
      </label>

      <label className="block">
        <span className="field-label">Email</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field mt-1.5"
        />
      </label>

      <label className="block">
        <span className="field-label">
          Phone <span className="font-normal text-muted">(optional)</span>
        </span>
        <input
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="field tnum mt-1.5"
        />
      </label>

      <label className="block">
        <span className="field-label">Password</span>
        <input
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field mt-1.5"
        />
        <span className="mt-2 flex items-center gap-2">
          <span className="flex flex-1 gap-1" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                  password.length === 0
                    ? "bg-line"
                    : i < strength
                      ? strength === 1
                        ? "bg-danger"
                        : strength === 2
                          ? "bg-warn"
                          : "bg-success"
                      : "bg-line"
                }`}
              />
            ))}
          </span>
          <span className="w-24 text-right text-xs text-muted">
            {password.length === 0
              ? "8+ characters"
              : strength === 1
                ? "Weak"
                : strength === 2
                  ? "Good"
                  : "Strong"}
          </span>
        </span>
      </label>

      <button
        type="submit"
        disabled={busy}
        className="btn btn-primary btn-lg btn-block !mt-6"
      >
        {busy ? (
          <>
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
            />
            Creating account…
          </>
        ) : (
          "Create account"
        )}
      </button>
    </form>
  );
}
