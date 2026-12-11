"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authAPI } from "../../api/auth";

/** Confirms a donor's email from the link, signs them in, and opens the donor area. */
export default function VerifyClient() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!token) { if (!cancelled) setError("This link is missing its code."); return; }
      try {
        await authAPI.verifyEmail(token);
        if (!cancelled) router.replace("/donor");
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || "This link is invalid or has expired.");
      }
    };
    run();
    return () => { cancelled = true; };
  }, [token, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 text-center">
      {error ? (
        <div>
          <h1 className="text-xl font-black text-slate-900">Could not confirm your email</h1>
          <p className="mt-2 text-sm text-slate-600">{error} You can apply again with the same email to get a new link.</p>
          <Link href="/donor/signup" className="mt-4 inline-block text-sm font-bold text-blue-700 hover:underline">Apply again</Link>
        </div>
      ) : (
        <p className="text-sm text-slate-600">Confirming your email…</p>
      )}
    </div>
  );
}
