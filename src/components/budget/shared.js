"use client";

import { useRef, useState } from "react";
import { FiCheckCircle, FiClock, FiDownload, FiEye, FiFileText, FiPaperclip, FiX, FiXCircle } from "react-icons/fi";
import { toast } from "../Toast";
import { openContractDocument } from "../../app/api/contractAPI";

/** Shared pieces for the three Budget management areas: company, donor, admin. */

export const DONOR_TYPES = [
  { value: "bank", label: "Bank" },
  { value: "microfinance", label: "Microfinance" },
  { value: "investor", label: "Investor" },
  { value: "private", label: "Private funder" },
  { value: "ngo", label: "NGO" },
  { value: "foundation", label: "Foundation" },
  { value: "government", label: "Government" },
  { value: "other", label: "Other" },
];
export const typeLabel = (v) => DONOR_TYPES.find((t) => t.value === v)?.label || v || "";

export const SECTORS = [
  "Education", "Health", "Agriculture", "Small business", "Women's empowerment",
  "Youth", "Technology", "Environment", "Housing", "Community", "Humanitarian",
];

export const REPLY_LABELS = { interested: "Interested", more_info: "Needs more information", declined: "Declined" };

export const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export const money = (n, currency) =>
  n === null || n === undefined || n === "" ? "" : `${currency || ""} ${Number(n).toLocaleString()}`.trim();

export const range = (d) => {
  const min = money(d.minAmount, d.currency);
  const max = money(d.maxAmount, d.currency);
  if (min && max) return `${min} – ${max}`;
  if (min) return `From ${min}`;
  if (max) return `Up to ${max}`;
  return "Any amount";
};

export const fmtDate = (v) => (v ? new Date(v).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "");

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
  not_submitted: { label: "Not verified", cls: "bg-slate-100 text-slate-600", Icon: FiClock },
  pending: { label: "Verification pending", cls: "bg-amber-100 text-amber-800", Icon: FiClock },
  approved: { label: "Verified", cls: "bg-green-100 text-green-800", Icon: FiCheckCircle },
  rejected: { label: "Verification not approved", cls: "bg-red-100 text-red-700", Icon: FiXCircle },
};

export function KycBadge({ status }) {
  const k = KYC[status] || KYC.not_submitted;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${k.cls}`}>
      <k.Icon size={11} /> {k.label}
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
  if (!documents?.length) return <p className="text-xs text-slate-400">No documents</p>;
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
              <FiEye size={11} /> View
            </button>
            <button type="button" onClick={() => open(d, "download")} title="Download"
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
export function FilePicker({ files, onChange, label = "Attach documents" }) {
  const ref = useRef(null);
  const add = (picked) => {
    const next = [...files];
    for (const f of picked) {
      const ext = f.name.split(".").pop().toLowerCase();
      if (!ACCEPT.includes(`.${ext}`)) { toast.error(`${f.name}: attach a PDF, Word document or image`); continue; }
      if (f.size > MAX_BYTES) { toast.error(`${f.name} is over 10 MB`); continue; }
      if (next.length >= 5) { toast.error("Up to 5 documents at a time"); break; }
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
          <button type="button" onClick={() => onChange(files.filter((_, j) => j !== i))} className="rounded p-0.5 text-slate-500 hover:text-red-600" aria-label="Remove">
            <FiX size={13} />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => ref.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 px-3 py-3 text-xs font-semibold text-slate-500 hover:border-blue-300 hover:text-blue-700">
        <FiPaperclip size={13} /> {label}
      </button>
      <input ref={ref} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => add([...(e.target.files || [])])} />
      <p className="text-[11px] text-slate-400">PDF, Word or image. Up to 5 files, 10 MB each.</p>
    </div>
  );
}

/** KYC panel used by both a company and a donor to verify themselves. */
export function KycPanel({ kyc, onSubmit, fetchLinks, who }) {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">Verification (KYC)</p>
        <KycBadge status={kyc?.status} />
      </div>
      {kyc?.status === "approved" && <p className="text-sm text-slate-600">{who} is verified.</p>}
      {kyc?.status === "pending" && <p className="text-sm text-slate-600">Your documents are with the Iris Monde admin for review. You can add more while you wait.</p>}
      {kyc?.status === "rejected" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"><b>Not approved:</b> {kyc.note} Please upload what is missing.</p>
      )}
      {(!kyc || kyc.status === "not_submitted") && (
        <p className="text-sm text-slate-600">
          Upload documents that prove who {who === "Your company" ? "your company is" : "your organisation is"}: registration certificate, ID of the responsible person, proof of address.
        </p>
      )}
      {kyc?.documents?.length > 0 && <DocumentList documents={kyc.documents} fetchLinks={fetchLinks} />}
      {kyc?.status !== "approved" && <KycUpload onSubmit={onSubmit} />}
    </div>
  );
}


function KycUpload({ onSubmit }) {
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!files.length) return toast.error("Attach at least one document");
    setBusy(true);
    const ok = await onSubmit(files);
    setBusy(false);
    if (ok) setFiles([]);
  };
  return (
    <div className="space-y-2">
      <FilePicker files={files} onChange={setFiles} label="Attach verification documents" />
      <button type="button" onClick={send} disabled={busy}
        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
        {busy ? "Uploading…" : "Submit for verification"}
      </button>
    </div>
  );
}
