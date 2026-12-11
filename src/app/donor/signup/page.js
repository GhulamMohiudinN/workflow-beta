"use client";

import { useState } from "react";
import Link from "next/link";
import { FiMail } from "react-icons/fi";
import { toast } from "../../../components/Toast";
import { budgetAPI } from "../../api/budgetAPI";
import { Field, inputCls } from "../../../components/budget/shared";
import DonorProfileForm, { EMPTY_PROFILE } from "../DonorProfileForm";

/** Public: a donor or investor applies for an account. */
export default function DonorSignupPage() {
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [account, setAccount] = useState({ email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.organisationName.trim()) return toast.error("Organisation name is required");
    if (!form.contactName.trim()) return toast.error("Contact person is required");
    if (account.password !== account.confirm) return toast.error("Passwords do not match");
    if (account.password.length < 8 || !/\d/.test(account.password) || !/[a-zA-Z]/.test(account.password)) {
      return toast.error("Password must be at least 8 characters and include a letter and a number");
    }
    setBusy(true);
    const res = await budgetAPI.donorSignup({ ...form, email: account.email, password: account.password });
    setBusy(false);
    if (!res.success) return toast.error(res.error || "Could not create the account");
    if (res.emailSent === false) toast.error("Account created, but the confirmation email could not be sent. Try again in a few minutes.");
    setSentTo(res.email);
  };

  if (sentTo) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <FiMail size={32} className="mx-auto text-blue-700" />
          <h1 className="mt-3 text-xl font-black text-slate-900">Check your email</h1>
          <p className="mt-2 text-sm text-slate-600">
            We sent a confirmation link to <b>{sentTo}</b>. Confirm your email, then sign in to upload your verification documents.
          </p>
          <Link href="/login" className="mt-5 inline-block text-sm font-bold text-blue-700 hover:underline">Go to sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)] px-4 py-10">
      <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="Iris Monde" className="h-10 w-10 rounded-lg object-contain" />
          <div>
            <h1 className="text-xl font-black text-slate-900">Join Iris Monde as a donor or investor</h1>
            <p className="text-sm text-slate-500">
              Receive funding requests from verified companies. Your organisation is checked (KYC) before it becomes visible, and companies never see your contact details.
            </p>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-black uppercase tracking-wider text-slate-400">Your organisation</p>
          <DonorProfileForm form={form} setForm={setForm} />
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-black uppercase tracking-wider text-slate-400">Your sign-in</p>
          <Field label="Email">
            <input type="email" required value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} className={inputCls} autoComplete="email" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Password" hint="At least 8 characters, with a letter and a number.">
              <input type="password" required value={account.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} className={inputCls} autoComplete="new-password" />
            </Field>
            <Field label="Confirm password">
              <input type="password" required value={account.confirm} onChange={(e) => setAccount({ ...account, confirm: e.target.value })} className={inputCls} autoComplete="new-password" />
            </Field>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={busy} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
            {busy ? "Creating account…" : "Apply"}
          </button>
          <Link href="/login" className="text-sm font-semibold text-slate-500 hover:text-slate-800">Already have an account? Sign in</Link>
        </div>
      </form>
    </div>
  );
}
