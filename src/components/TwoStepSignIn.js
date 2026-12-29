"use client";

/**
 * Turn two-step sign-in on or off for the signed-in person.
 *
 * Optional per person: with it on, signing in also needs a 6-digit code that
 * is emailed to them. The current password is asked for either way, so a
 * session left open on someone else's screen can't quietly change it.
 */

import { useEffect, useState } from "react";
import { FiCheckCircle, FiLock, FiShield } from "react-icons/fi";
import { authAPI } from "../app/api/auth";
import { toast } from "./Toast";
import { tr } from "../i18n/tr";
import { useT } from "../i18n";

export default function TwoStepSignIn({ className = "" }) {
  const { msg } = useT();
  const [enabled, setEnabled] = useState(null); // null while loading
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    authAPI.getProfile()
      .then((result) => { if (alive) setEnabled(!!(result?.user || result)?.twoFactorEnabled); })
      .catch(() => {
        try { if (alive) setEnabled(!!JSON.parse(localStorage.getItem("user") || "{}").twoFactorEnabled); }
        catch { if (alive) setEnabled(false); }
      });
    return () => { alive = false; };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!password) { toast.error(tr("Enter your current password")); return; }
    setSaving(true);
    try {
      const result = await authAPI.setTwoFactor(!enabled, password);
      setEnabled(!!result.twoFactorEnabled);
      setOpen(false);
      setPassword("");
      toast.success(result.twoFactorEnabled
        ? tr("Two-step sign-in is on. Next time, you'll also enter a code from your email.")
        : tr("Two-step sign-in is off."));
    } catch (err) {
      toast.error(msg(err.response?.data?.message || tr("Could not change two-step sign-in")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`rounded-xl border border-[var(--color-border)] bg-white p-5 ${className}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${enabled ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-[var(--color-primary)]"}`}>
            {enabled ? <FiCheckCircle size={17} /> : <FiShield size={17} />}
          </div>
          <div>
            <h2 className="flex flex-wrap items-center gap-2 text-sm font-black text-[var(--color-text)]">
              {tr("Two-step sign-in")}
              {enabled !== null && (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${enabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                  {enabled ? tr("On") : tr("Off")}
                </span>
              )}
            </h2>
            <p className="mt-1 text-xs font-medium text-[var(--color-muted)]">
              {tr("When it's on, signing in also needs a 6-digit code we email to you. Someone who learns your password still can't get in.")}
            </p>
          </div>
        </div>
        {enabled !== null && !open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`shrink-0 rounded-lg px-4 py-2 text-sm font-bold ${enabled
              ? "border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]"
              : "bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"}`}
          >
            {enabled ? tr("Turn off") : tr("Turn on")}
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="mt-4 border-t border-[var(--color-border)] pt-4">
          <label htmlFor="two-step-password" className="block text-xs font-black text-[var(--color-text)] mb-1.5">
            {tr("Confirm with your current password")}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <FiLock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-faint)]" />
              <input
                id="two-step-password"
                type="password"
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] py-2.5 pl-9 pr-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]"
                placeholder="••••••••"
              />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setOpen(false); setPassword(""); }} className="flex-1 rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-bold text-[var(--color-muted)] hover:bg-[var(--color-surface-hover)] sm:flex-none">
                {tr("Cancel")}
              </button>
              <button type="submit" disabled={saving} className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-50 sm:flex-none ${enabled ? "bg-red-600 hover:bg-red-700" : "bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)]"}`}>
                {saving ? tr("Saving...") : enabled ? tr("Turn off") : tr("Turn on")}
              </button>
            </div>
          </div>
          {!enabled && (
            <p className="mt-2 text-[11px] font-medium text-[var(--color-muted)]">
              {tr("Make sure you can open the email account you sign in with: the code goes there.")}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
