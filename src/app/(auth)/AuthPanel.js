"use client";
import { tr } from "../../i18n/tr";
/**
 * Shared right-side panel used by all auth pages.
 * Matches the blue design system (var(--color-primary)).
 */
import { FiCheckCircle, FiUsers, FiLayers, FiShield, FiCpu } from "react-icons/fi";
import { useT } from "../../i18n";

const BENEFITS = [
  { icon: FiCheckCircle, title: "auth.panel.b1Title", desc: "auth.panel.b1Text" },
  { icon: FiUsers,       title: "auth.panel.b2Title", desc: "auth.panel.b2Text" },
  { icon: FiLayers,      title: "auth.panel.b3Title", desc: "auth.panel.b3Text" },
];

export default function AuthPanel({ subtitle }) {
  const { t } = useT();
  subtitle = subtitle || t("auth.panel.subtitle");
  return (
    <div className="hidden lg:flex flex-1 bg-linear-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="flex flex-col items-center justify-center w-full p-8">
        <div className="max-w-sm w-full space-y-5">
          {/* Logo */}
          <div className="flex flex-col items-center space-y-3">
            <img src="/logo.png" alt={tr("Iris Monde")} className="h-16 w-16 rounded-[7px] object-contain shadow-lg" />
            <div className="text-center">
              <h1 className="text-2xl font-black text-[var(--color-text)]">{tr("Iris Monde")}</h1>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">{tr("Workspace")}</p>
              <p className="text-[var(--color-primary)] font-semibold text-sm mt-1">{subtitle}</p>
            </div>
          </div>

          {/* Benefits */}
          <div className="bg-white/70 backdrop-blur-sm rounded-xl p-5 space-y-4 border border-[var(--color-border)] shadow-sm">
            {BENEFITS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="bg-blue-50 p-2 rounded-lg shrink-0 border border-blue-100">
                  <Icon className="h-4 w-4 text-[var(--color-primary)]" />
                </div>
                <div>
                  <h4 className="font-black text-[var(--color-text)] text-sm">{t(title)}</h4>
                  <p className="text-xs text-[var(--color-muted)] font-medium">{t(desc)}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Security row */}
          <div className="flex items-center justify-center gap-4 pt-2 border-t border-[var(--color-border)]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]">
              <FiShield className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              {t("auth.panel.isolated")}
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]">
              <FiCpu className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              {t("auth.panel.encrypted")}
            </div>
          </div>
          <div className="text-xs">
            {t("auth.panel.isolatedText")}
          </div>
        </div>
      </div>
    </div>
  );
}
