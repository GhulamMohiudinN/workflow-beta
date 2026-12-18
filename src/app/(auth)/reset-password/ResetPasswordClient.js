"use client";

import { tr } from "../../../i18n/tr";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { resetPasswordSchema } from "../../formValidationScheme/authSchema";
import { authAPI } from "../../api/auth";
import Link from "next/link";
import { toast } from "../../../components/Toast";
import {
  FiEye, FiEyeOff, FiLock, FiCheckCircle,
} from "react-icons/fi";
import { LanguageSwitch, useT } from "../../../i18n";

export default function ResetPasswordClient() {
  // ── Read token directly from the URL on the client ──────────────────────
  // This is the reliable approach in Next.js 15 where searchParams is async
  // on the server. useSearchParams() is always synchronous on the client.
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  // A donor invited by the admin lands here to choose their first password.
  const page = searchParams.get("invite") === "1" ? "auth.invitePage" : "auth.resetPage";

  const [loading,             setLoading]             = useState(false);
  const [error,               setError]               = useState(null);
  const [success,             setSuccess]             = useState(null);
  const [showPassword,        setShowPassword]        = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const router = useRouter();
  const { t, msg } = useT();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(resetPasswordSchema),
    mode: "onTouched",
  });

  const onSubmit = async (data) => {
    if (!token) {
      setError(t("auth.resetPage.missing"));
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await authAPI.resetPassword(token, data.password, data.confirmPassword);
      setSuccess(t(`${page}.success`));
      toast.success(t(`${page}.successToast`));
      setTimeout(() => router.push("/login"), 1500);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        t("auth.resetPage.failed");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const fieldCls = (hasError) =>
    `mt-1 block w-full rounded-lg border px-3 py-3 text-sm text-[var(--color-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-all ${
      hasError ? "border-red-400" : "border-[var(--color-border)]"
    }`;

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center py-12 px-4">

      <div className="w-full max-w-md">
        <div className="mb-3 flex justify-end"><LanguageSwitch /></div>
        <div className="bg-white rounded-xl shadow-[var(--shadow-popover)] border border-[var(--color-border)] p-8">

          {/* Logo */}
          <div className="flex justify-center mb-6">
            <img src="/logo.png" alt={tr("Iris Monde Workspace")} className="h-14 w-14 rounded-[7px] object-contain shadow-md" />
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-black text-[var(--color-text)]">{t(`${page}.title`)}</h2>
            <p className="mt-2 text-sm text-[var(--color-muted)] font-medium">
              {t(`${page}.intro`)}
            </p>
          </div>

          {/* ── Success state ─────────────────────────────────────────────── */}
          {success ? (
            <div className="flex flex-col items-center text-center py-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border-2 border-emerald-100 mb-4">
                <FiCheckCircle className="h-7 w-7 text-[var(--color-success)]" />
              </div>
              <p className="text-sm font-semibold text-[var(--color-success)]">{success}</p>
            </div>

          ) : token ? (
            /* ── Reset form (token present) ──────────────────────────────── */
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* New password */}
              <div className="relative">
                <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">
                  <FiLock className="inline mr-1.5 h-4 w-4" />
                  {t("auth.resetPage.newPassword")}
                </label>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  {...register("password")}
                  className={fieldCls(!!errors.password)}
                  placeholder={t("auth.resetPage.newPh")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-10 text-[var(--color-faint)] hover:text-[var(--color-muted)]"
                  aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-red-500">{msg(errors.password.message)}</p>
                )}
              </div>

              {/* Confirm password */}
              <div className="relative">
                <label className="block text-sm font-semibold text-[var(--color-text)] mb-1.5">
                  <FiLock className="inline mr-1.5 h-4 w-4" />
                  {t("auth.resetPage.confirm")}
                </label>
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  {...register("confirmPassword")}
                  className={fieldCls(!!errors.confirmPassword)}
                  placeholder={t("auth.resetPage.confirmPh")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-3 top-10 text-[var(--color-faint)] hover:text-[var(--color-muted)]"
                  aria-label={showConfirmPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                >
                  {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                </button>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs font-medium text-red-500">{msg(errors.confirmPassword.message)}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] py-3 text-sm font-black text-white transition-colors disabled:opacity-70 shadow-md"
              >
                {loading ? t("auth.resetPage.resetting") : t(`${page}.submit`)}
              </button>

              {error && (
                <p className="text-sm font-medium text-red-500 text-center">{error}</p>
              )}
            </form>

          ) : (
            /* ── No token state ──────────────────────────────────────────── */
            <div className="text-sm font-medium text-red-500 text-center">
              {t("auth.resetPage.missing")}
            </div>
          )}

          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="text-sm font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
            >
              {t("auth.forgotPage.backToLogin")}
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
