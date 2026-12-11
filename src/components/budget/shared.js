"use client";

import { useRef, useState } from "react";
import { FiCheckCircle, FiClock, FiDownload, FiEye, FiFileText, FiPaperclip, FiX, FiXCircle } from "react-icons/fi";
import { toast } from "../Toast";
import { openContractDocument } from "../../app/api/contractAPI";
import { useT } from "../../i18n";

/** Shared pieces for the three Budget management areas: company, donor, admin. */

export const DONOR_TYPE_VALUES = ["bank", "microfinance", "investor", "private", "ngo", "foundation", "government", "other"];
export const REPLY_TYPES = ["interested", "more_info", "declined"];

export const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

/**
 * Words and formats for Budget management in the reader's language.
 * Server data stays as stored (codes such as "bank" or "interested"); this
 * turns it into text, and dates and amounts into the reader's format.
 */
export function useBudgetText() {
  const { t, msg, lang, locale } = useT();
  const money = (n, currency) =>
    n === null || n === undefined || n === "" ? "" : `${currency || ""} ${Number(n).toLocaleString(locale)}`.trim();
  const fmtDate = (v) => (v ? new Date(v).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" }) : "");
  const replyLabel = (type) => t(`budget.reply.${type}`);
  const typeLabel = (v) => (v ? t(`budget.types.${v}`) : "");
  const params = (p = {}) => ({
    ...p,
    reply: p.type ? replyLabel(p.type) : p.reply,
    amount: p.amount !== undefined && typeof p.amount === "number" ? money(p.amount, p.currency) : p.amount,
    limit: p.limit !== undefined && typeof p.limit === "number" ? money(p.limit, p.limitCurrency) : p.limit,
  });
  return {
    t, msg, lang, locale, money, fmtDate, replyLabel, typeLabel,
    donorTypes: DONOR_TYPE_VALUES.map((value) => ({ value, label: typeLabel(value) })),
    sectors: t("budget.sectors"),
    range: (d) => {
      const min = money(d.minAmount, d.currency);
      const max = money(d.maxAmount, d.currency);
      if (min && max) return t("budget.range.between", { min, max });
      if (min) return t("budget.range.from", { min });
      if (max) return t("budget.range.upTo", { max });
      return t("budget.range.any");
    },
    fitLabel: (score) => t(score >= 80 ? "budget.fit.strong" : score >= 50 ? "budget.fit.good" : "budget.fit.possible"),
    heldText: (h) => t(`budget.held.${h.code}`, h.params || {}),
    // History lines: written from their code when there is one, otherwise the stored English text.
    eventText: (e) => {
      if (!e.code) return e.text;
      const p = params(e.params);
      if (e.code === "held") p.reasons = (e.params?.reasons || []).map((h) => t(`budget.held.${h.code}`, h.params || {})).join(" ; ");
      return t(`budget.events.${e.code}`, p);
    },
    reasonText: (r) => (r.code ? t(`budget.reasons.${r.code}`, params(r.params)) : r.text),
    // The server replaces names and contact details in a donor's description
    // with fixed English words; show those words in the reader's language.
    aboutText: (about) => String(about || "")
      .replaceAll("This organisation", t("budget.redacted.name"))
      .replaceAll("[email removed]", t("budget.redacted.email"))
      .replaceAll("[website removed]", t("budget.redacted.website"))
      .replaceAll("[phone removed]", t("budget.redacted.phone")),
  };
}

export function Field({ label, hint, children }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

export function Tags({ items }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((s) => (
        <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{s}</span>
      ))}
    </div>
  );
}

const KYC = {
  not_submitted: { cls: "bg-slate-100 text-slate-600", Icon: FiClock },
  pending: { cls: "bg-amber-100 text-amber-800", Icon: FiClock },
  approved: { cls: "bg-green-100 text-green-800", Icon: FiCheckCircle },
  rejected: { cls: "bg-red-100 text-red-700", Icon: FiXCircle },
};

export function KycBadge({ status }) {
  const { t } = useT();
  const key = KYC[status] ? status : "not_submitted";
  const k = KYC[key];
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${k.cls}`}>
      <k.Icon size={11} /> {t(`budget.kyc.${key}`)}
    </span>
  );
}

export function Pill({ children, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    blue: "bg-blue-100 text-blue-800",
    green: "bg-green-100 text-green-800",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-700",
  };
  return <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}

/** A list of stored documents with View / Download, links fetched on demand. */
export function DocumentList({ documents, fetchLinks }) {
  const { t } = useT();
  if (!documents?.length) return <p className="text-xs text-slate-400">{t("common.noDocuments")}</p>;
  const open = async (doc, mode) => {
    const result = await openContractDocument(() => fetchLinks(doc.id), mode);
    if (!result.ok) toast.error(result.error);
  };
  return (
    <div className="space-y-1.5">
      {documents.map((d) => (
        <div key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <FiFileText size={14} className="shrink-0 text-blue-600" />
            <span className="truncate text-xs font-semibold text-slate-800">{d.fileName}</span>
          </div>
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => open(d, "view")}
              className="flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100">
              <FiEye size={11} /> {t("common.view")}
            </button>
            <button type="button" onClick={() => open(d, "download")} title={t("common.download")}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-slate-600 hover:bg-slate-50">
              <FiDownload size={11} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

const ACCEPT = ".pdf,.doc,.docx,.png,.jpg,.jpeg";
const MAX_BYTES = 10 * 1024 * 1024;

/** Pick up to five PDF, Word or image files of 10 MB or less. */
export function FilePicker({ files, onChange, label }) {
  const { t } = useT();
  const ref = useRef(null);
  const add = (picked) => {
    const next = [...files];
    for (const f of picked) {
      const ext = f.name.split(".").pop().toLowerCase();
      if (!ACCEPT.includes(`.${ext}`)) { toast.error(t("budget.files.wrongType", { name: f.name })); continue; }
      if (f.size > MAX_BYTES) { toast.error(t("budget.files.tooBig", { name: f.name })); continue; }
      if (next.length >= 5) { toast.error(t("budget.files.tooMany")); break; }
      next.push(f);
    }
    onChange(next);
    if (ref.current) ref.current.value = "";
  };
  return (
    <div className="space-y-1.5">
      {files.map((f, i) => (
        <div key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2">
          <span className="flex min-w-0 items-center gap-2 truncate text-xs font-semibold text-slate-800"><FiPaperclip size={12} /> {f.name}</span>
          <button type="button" onClick={() => onChange(files.filter((_, j) => j !== i))} className="rounded p-0.5 text-slate-500 hover:text-red-600" aria-label={t("common.remove")}>
            <FiX size={13} />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => ref.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 px-3 py-3 text-xs font-semibold text-slate-500 hover:border-blue-300 hover:text-blue-700">
        <FiPaperclip size={13} /> {label || t("budget.files.attach")}
      </button>
      <input ref={ref} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => add([...(e.target.files || [])])} />
      <p className="text-[11px] text-slate-400">{t("budget.files.rule")}</p>
    </div>
  );
}

/** KYC panel used by both a company and a donor to verify themselves. */
/** who: "company" or "organisation". */
export function KycPanel({ kyc, onSubmit, fetchLinks, who }) {
  const { t } = useT();
  const company = who === "company";
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">{t("budget.kycPanel.title")}</p>
        <KycBadge status={kyc?.status} />
      </div>
      {kyc?.status === "approved" && <p className="text-sm text-slate-600">{t(company ? "budget.kycPanel.verifiedCompany" : "budget.kycPanel.verifiedOrg")}</p>}
      {kyc?.status === "pending" && <p className="text-sm text-slate-600">{t("budget.kycPanel.pending")}</p>}
      {kyc?.status === "rejected" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"><b>{t("budget.kycPanel.notApproved")}</b> {kyc.note} {t("budget.kycPanel.uploadMissing")}</p>
      )}
      {(!kyc || kyc.status === "not_submitted") && (
        <p className="text-sm text-slate-600">{t(company ? "budget.kycPanel.introCompany" : "budget.kycPanel.introOrg")}</p>
      )}
      {kyc?.documents?.length > 0 && <DocumentList documents={kyc.documents} fetchLinks={fetchLinks} />}
      {kyc?.status !== "approved" && <KycUpload onSubmit={onSubmit} />}
    </div>
  );
}


function KycUpload({ onSubmit }) {
  const { t } = useT();
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!files.length) return toast.error(t("budget.kycPanel.attachOne"));
    setBusy(true);
    const ok = await onSubmit(files);
    setBusy(false);
    if (ok) setFiles([]);
  };
  return (
    <div className="space-y-2">
      <FilePicker files={files} onChange={setFiles} label={t("budget.kycPanel.attach")} />
      <button type="button" onClick={send} disabled={busy}
        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
        {busy ? t("budget.kycPanel.uploading") : t("budget.kycPanel.submit")}
      </button>
    </div>
  );
}
