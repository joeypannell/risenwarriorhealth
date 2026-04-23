"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function UnlockPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({ error: "denied" }));
        setError(j.error ?? "denied");
        setLoading(false);
        return;
      }
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="relative w-[320px] border border-border-accent bg-surface corner-brackets p-6">
        <span className="corner-tr" aria-hidden />
        <span className="corner-bl" aria-hidden />

        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center border border-border-accent">
            <span className="font-mono text-[10px] font-bold text-data-orange">
              IP
            </span>
          </div>
          <span className="font-sans text-[11px] font-bold uppercase tracking-caps text-text-secondary">
            IRONMAN <span className="text-data-orange">//</span> COMMAND
          </span>
        </div>

        <div className="mb-5 font-sans text-[10px] uppercase tracking-caps text-text-dim">
          AUTH REQUIRED
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          <label className="block">
            <span className="mb-1 block font-sans text-[9px] uppercase tracking-caps text-text-dim">
              PASSPHRASE
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              autoComplete="current-password"
              className="w-full border border-border bg-bg px-3 py-2 font-mono text-[12px] text-text-primary outline-none focus:border-data-orange"
            />
          </label>
          {error && (
            <div className="border border-data-red/40 bg-data-red/10 px-2 py-1 font-mono text-[10px] text-data-red">
              &gt; {error.toUpperCase()}
            </div>
          )}
          <button
            type="submit"
            disabled={loading || !password}
            className="w-full border border-data-orange bg-data-orange/10 px-3 py-2 font-sans text-[11px] font-bold uppercase tracking-caps text-data-orange hover:bg-data-orange/20 disabled:opacity-40"
          >
            {loading ? "VERIFYING…" : "> AUTHENTICATE"}
          </button>
        </form>

        <div className="mt-5 font-mono text-[9px] leading-relaxed text-text-dim">
          SINGLE OPERATOR. SINGLE PASSPHRASE. SESSION 7D.
        </div>
      </div>
    </div>
  );
}
