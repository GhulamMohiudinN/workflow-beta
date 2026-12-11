"use client";
import { tr } from "../../../i18n/tr";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { forgotPasswordSchema } from "../../formValidationScheme/authSchema";
import { authAPI } from "../../api/auth";
import Link from "next/link";
import { toast } from "../../../components/Toast";
import { FiMail, FiArrowLeft, FiShield, FiCheckCircle } from "react-icons/fi";
import { LanguageSwitch, useT } from "../../../i18n";

export default function ForgotPasswordPage() {
  const [loading,        setLoading]        = useState(false);
  const [error,          setError]          = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const router = useRouter();
  const { t, msg } = useT();

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: yupResolver(forgotPasswordSchema) });

  const onSubmit = async (data) => {
    setLoading(true); setError(null); setSuccessMessage(null);
    try {
      await authAPI.requestPasswordReset(data.email);
      setSuccessMessage(t("auth.forgotPage.sent"));
      toast.success(t("auth.forgotPage.sentToast"));
    } catch (err) {
      const message = err.response?.data?.message || err.message || t("auth.forgotPage.failed");
      setError(message); toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center py-12 px-4">

      <div className="w-full max-w-md">
        {/* Card */}
        <div className="mb-3 flex justify-end"><LanguageSwitch /></div>
        <div className="bg-white rounded-xl shadow-[var(--shadow-popover)] border border-[var(--color-border)] p-8">
          {/* Logo */}
          <div className="flex justify-center mb-6">
            <img src="/logo.png" alt={tr("Iris Monde Workspace")} className="h-14 w-14 rounded-[7px] object-contain shadow-md" />
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-black text-[var(--color-text)]">{t("auth.forgotPage.title")}</h2>
            <p className="mt-2 text-sm text-[var(--color-muted)] font-medium">
              {t("auth.forgotPage.intro")}
            </p>
          </div>

          {successMessage ? (
            <div className="flex flex-col items-center text-center py-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border-2 border-emerald-100 mb-4">
                <FiCheckCircle className="h-7 w-7 text-[var(--color-success)]" />
              </div>
              <p className="text-sm font-semibold text-[var(--color-text)] mb-6">{successMessage}</p>
              <Link href="/login" className="text-sm font-black text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]">
                {t("auth.forgotPage.backToLogin")}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">{t("auth.forgotPage.email")}</label>
                <div className="relative">
                  <FiMail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-faint)]" />
                  <input
                    type="email" autoComplete="email" {...register("email")}
                    className={`appearance-none block w-full pl-10 pr-3 py-3 border ${errors.email ? "border-red-400" : "border-[var(--color-border)]"} rounded-lg text-sm text-[var(--color-text)] placeholder-[var(--color-faint)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] transition-all`}
                    placeholder="you@example.com"
                  />
                </div>
                {errors.email && <p className="mt-1 text-xs font-medium text-red-500">{msg(errors.email.message)}</p>}
              </div>

              <button
                type="submit" disabled={loading}
                className="w-full rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] py-3 text-sm font-black text-white transition-colors disabled:opacity-70 shadow-md"
              >
                {loading ? t("auth.forgotPage.sending") : t("auth.forgotPage.send")}
              </button>

              {error && <p className="text-sm font-medium text-red-500 text-center">{error}</p>}

              <div className="flex items-center gap-2 justify-center">
                <FiShield className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                <span className="text-xs text-[var(--color-muted)] font-medium">{t("auth.forgotPage.secure")}</span>
              </div>
            </form>
          )}

          <div className="mt-6 flex items-center justify-center gap-4 text-sm">
            <Link href="/login" className="font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] flex items-center gap-1">
              <FiArrowLeft className="h-4 w-4" /> {t("auth.forgotPage.backToLogin")}
            </Link>
            <span className="text-[var(--color-border-strong)]">·</span>
            <button onClick={() => router.push("/")} className="font-semibold text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors">
              {t("auth.forgotPage.home")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
