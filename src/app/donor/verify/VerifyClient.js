"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authAPI } from "../../api/auth";
import { t as translateNow, useT } from "../../../i18n";

/** Confirms a donor's email from the link, signs them in, and opens the donor area. */
export default function VerifyClient() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [error, setError] = useState(null);
  const { t } = useT();

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!token) { if (!cancelled) setError(translateNow("budget.donor.verify.missingCode")); return; }
      try {
        await authAPI.verifyEmail(token);
        if (!cancelled) router.replace("/donor");
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || translateNow("budget.donor.verify.invalid"));
      }
    };
    run();
    return () => { cancelled = true; };
  }, [token, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 text-center">
      {error ? (
        <div>
          <h1 className="text-xl font-black text-slate-900">{t("budget.donor.verify.failedTitle")}</h1>
          <p className="mt-2 text-sm text-slate-600">{error} {t("budget.donor.verify.applyAgainHint")}</p>
          <Link href="/donor/signup" className="mt-4 inline-block text-sm font-bold text-blue-700 hover:underline">{t("budget.donor.verify.applyAgain")}</Link>
        </div>
      ) : (
        <p className="text-sm text-slate-600">{t("budget.donor.verify.confirming")}</p>
      )}
    </div>
  );
}
