"use client";

import { Fragment, useCallback, useEffect, useSyncExternalStore } from "react";
import en from "./en";
import fr from "./fr";
import { translateServerMessage } from "./serverMessages";
import { LANGUAGE_COOKIE, getLanguage, setRenderLanguage } from "./tr";

export { tr, getLanguage } from "./tr";

/**
 * English / French for the whole app.
 *
 * The choice is kept in a cookie (not localStorage, which several sign-out
 * buttons clear), so it survives signing out and applies on the sign-in page.
 * Before anyone chooses, the browser's language decides.
 *
 *   const { t, lang } = useT();
 *   t("nav.dashboard")                    -> "Tableau de bord"
 *   t("budget.donorsCount", { count }) -> "3 donateurs"
 *
 * A key missing from French falls back to English, and a key missing from
 * both shows the key itself, so screens can be translated one at a time.
 * A dictionary entry can be a function of the values, for plurals.
 */

export const LANGUAGES = [
  { code: "en", label: "English", short: "EN" },
  { code: "fr", label: "Français", short: "FR" },
];

const DICTIONARIES = { en, fr };
const listeners = new Set();

export function setLanguage(code) {
  if (!DICTIONARIES[code]) return;
  document.cookie = `${LANGUAGE_COOKIE}=${code}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const lookup = (dict, key) => key.split(".").reduce((node, part) => (node == null ? undefined : node[part]), dict);

export function translate(lang, key, values) {
  let entry = lookup(DICTIONARIES[lang] || en, key);
  if (entry === undefined) entry = lookup(en, key);
  if (entry === undefined) return key;
  if (typeof entry === "function") return entry(values || {});
  if (Array.isArray(entry)) return entry; // lists, e.g. sector suggestions
  if (typeof entry !== "string") return key;
  if (!values) return entry;
  return entry.replace(/\{(\w+)\}/g, (whole, name) => (values[name] === undefined || values[name] === null ? whole : String(values[name])));
}

/** For code outside React components (toasts in helpers, formatters). */
export const t = (key, values) => translate(getLanguage(), key, values);

/** Locale for dates and numbers. */
export const localeOf = (lang) => (lang === "fr" ? "fr-FR" : "en-AU");

export function useT() {
  const lang = useSyncExternalStore(subscribe, getLanguage, () => "en");
  const tr = useCallback((key, values) => translate(lang, key, values), [lang]);
  // An English message from the server or a form check, in the reader's language.
  const msg = useCallback((message) => translateServerMessage(message, lang), [lang]);
  return { t: tr, msg, lang, locale: localeOf(lang), setLanguage };
}

/**
 * Wraps the app. Renders in English while React takes over the server's
 * HTML (which is always English), then in the chosen language; changing the
 * language renders the app again from the top, so every tr() text follows.
 * Also keeps <html lang> in step (screen readers, spell-check).
 */
export function LanguageRoot({ children }) {
  const lang = useSyncExternalStore(subscribe, getLanguage, () => "en");
  setRenderLanguage(lang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return <Fragment key={lang}>{children}</Fragment>;
}

/** EN | FR switch. */
export function LanguageSwitch({ className = "" }) {
  const { lang, t: tr } = useT();
  return (
    <div role="group" aria-label={tr("common.language")}
      className={`inline-flex shrink-0 items-center rounded-lg border border-[var(--color-border,#e2e8f0)] bg-white p-0.5 text-[11px] font-bold ${className}`}>
      {LANGUAGES.map((l) => (
        <button key={l.code} type="button" onClick={() => setLanguage(l.code)} title={l.label} aria-pressed={lang === l.code}
          className={`rounded-md px-2 py-1 transition ${lang === l.code ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"}`}>
          {l.short}
        </button>
      ))}
    </div>
  );
}
