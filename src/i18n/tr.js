/**
 * tr("English text") — the sentence itself is the key (as in gettext).
 *
 *   tr("Save changes")                      -> "Enregistrer les modifications"
 *   tr("{0} of {1} tasks done", [a, b])     -> "{0} tâches sur {1} terminées", filled in
 *
 * French comes from phrases.fr.js; a sentence not listed there stays English.
 * Most screens were converted to this automatically (scripts: see
 * phrases.fr.js), the newest screens use the keyed t() from ./index.js.
 *
 * Plain module on purpose (no "use client", no hooks): it is safe to call
 * from server code, event handlers, toasts and module-level getters.
 * <LanguageRoot> in ./index.js sets the language used while rendering and
 * re-renders the app when it changes.
 */
import FR from "./phrases.fr";
import { translateServerMessage } from "./serverMessages";

export const LANGUAGE_COOKIE = "iris_lang";
const SUPPORTED = ["en", "fr"];

function readCookie() {
  const m = document.cookie.match(new RegExp(`(?:^|; )${LANGUAGE_COOKIE}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}

/** The chosen language, or the browser's. Always "en" on the server. */
export function getLanguage() {
  if (typeof document === "undefined") return "en";
  const chosen = readCookie();
  if (chosen && SUPPORTED.includes(chosen)) return chosen;
  return (navigator.language || "").toLowerCase().startsWith("fr") ? "fr" : "en";
}

// Set by <LanguageRoot> while rendering, so the first render after a page
// load matches the server's English HTML before switching to French.
let renderLanguage = null;
export function setRenderLanguage(lang) {
  renderLanguage = lang;
}
const currentLanguage = () => renderLanguage || getLanguage();

const fill = (text, values) => {
  if (values == null) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name) => {
    const v = values[name];
    return v === undefined || v === null ? "" : String(v);
  });
};

export function tr(text, values) {
  if (typeof text !== "string") return text;
  let out = text;
  if (currentLanguage() === "fr") {
    const fr = FR[text];
    out = fr !== undefined ? fr : translateServerMessage(text, "fr", { patterns: false });
  }
  return fill(out, values);
}

/**
 * A sentence written by the server (activity log entry, notification, toast),
 * shown in the reader's language when its shape is known (see serverMessages.js).
 */
export function trServer(text) {
  if (typeof text !== "string" || currentLanguage() !== "fr") return text;
  const fr = FR[text];
  return fr !== undefined ? fr : translateServerMessage(text, "fr");
}

/** Locale for dates and numbers: French format when French is on, else the screen's own. */
export function dateLocale(fallback) {
  return currentLanguage() === "fr" ? "fr-FR" : fallback;
}
