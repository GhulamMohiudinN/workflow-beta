"use client";

import { tr, dateLocale } from "../../../i18n/tr";
import { useEffect, useRef, useState } from "react";
import useAutoRefresh from "../../utils/useAutoRefresh";
import {
  FiFileText, FiSend, FiTrash2, FiChevronDown, FiChevronUp,
  FiDownload, FiClock, FiCheckCircle, FiPaperclip, FiEye, FiX, FiEdit2,
} from "react-icons/fi";
import { toast } from "../../../components/Toast";
import { contractAPI, openContractDocument } from "../../api/contractAPI";

const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const ACCEPTED_DOCUMENTS = ".pdf,.doc,.docx";

const formatBytes = (n = 0) =>
  n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

/**
 * Downloads the contract with the signature on it: the attached PDF with a
 * signature page added, or the typed terms set out as a PDF.
 */
function SignedCopyButton({ contractId }) {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    const result = await openContractDocument(() => contractAPI.signedCopyLinks(contractId), "download");
    setBusy(false);
    if (!result.ok) toast.error(result.error);
  };
  return (
    <button type="button" onClick={download} disabled={busy}
      className="flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60">
      <FiDownload size={12} /> {busy ? tr("Preparing…") : tr("Download signed copy")}
    </button>
  );
}

/** The attached document's name with View and Download. */
function DocumentRow({ document: doc, fetchLinks }) {
  const open = async (mode) => {
    const result = await openContractDocument(fetchLinks, mode);
    if (!result.ok) toast.error(result.error);
  };
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <FiFileText size={16} className="shrink-0 text-red-500" />
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-800">{doc.fileName}</p>
          <p className="text-[11px] text-slate-400">{formatBytes(doc.fileSize)}</p>
        </div>
      </div>
      <div className="flex shrink-0 gap-1">
        <button type="button" onClick={() => open("view")}
          className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100">
          <FiEye size={11} />{" "}{tr("View")}</button>
        <button type="button" onClick={() => open("download")} title={tr("Download")}
          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50">
          <FiDownload size={11} />
        </button>
      </div>
    </div>
  );
}

/**
 * Edits a contract that is still waiting for a signature. Saving sends the
 * recipient a fresh link; the old one stops working.
 */
function EditContractForm({ contract, onSaved, onClose }) {
  const [form, setForm] = useState({
    title: contract.title || "",
    recipientName: contract.recipientName || "",
    recipientEmail: contract.recipientEmail || "",
    content: contract.content || "",
  });
  const [file, setFile] = useState(null);
  const [removeDocument, setRemoveDocument] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const pick = (picked) => {
    if (!picked) return;
    const ext = picked.name.split(".").pop().toLowerCase();
    if (!["pdf", "doc", "docx"].includes(ext)) return toast.error(tr("Attach a PDF or Word document"));
    if (picked.size > MAX_DOCUMENT_BYTES) return toast.error(tr("Documents must be 10 MB or smaller"));
    setFile(picked);
    setRemoveDocument(false);
  };

  const hasDocument = !!file || (!!contract.document && !removeDocument);

  const save = async () => {
    if (!form.title.trim()) return toast.error(tr("Contract title is required"));
    if (!form.recipientName.trim()) return toast.error(tr("Recipient name is required"));
    if (!form.recipientEmail.trim()) return toast.error(tr("Recipient email is required"));
    if (!form.content.trim() && !hasDocument) return toast.error(tr("Write the contract terms, attach a document, or both"));
    if (!window.confirm(tr("Save changes and send {0} a new link? The previous link will stop working.", [form.recipientEmail.trim()]))) return;

    setSaving(true);
    const res = await contractAPI.update(contract._id, { ...form, removeDocument: removeDocument ? "true" : "" }, file);
    setSaving(false);
    if (res.success) {
      toast.success(tr("Updated and re-sent to {0}", [res.contract?.recipientEmail || form.recipientEmail]));
      onSaved();
    } else {
      toast.error(res.error || tr("Could not update the contract"));
    }
  };

  return (
    <div className="iris-no-print space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{tr("Edit before signature")}</p>
        <button type="button" onClick={onClose} title={tr("Close")} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          <FiX size={14} />
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr("Contract Title")}>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} />
        </Field>
        <Field label={tr("Recipient Name")}>
          <input value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className={inputCls} />
        </Field>
      </div>
      <Field label={tr("Recipient Email")}>
        <input value={form.recipientEmail} type="email" onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })} className={inputCls} />
      </Field>

      <Field label={tr("Contract Document (PDF or Word)")}>
        {file ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <FiPaperclip size={14} className="shrink-0 text-blue-600" />
              <span className="truncate text-sm font-semibold text-slate-800">{file.name}</span>
              <span className="shrink-0 text-xs text-slate-500">{tr("New version")}</span>
            </div>
            <button type="button" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ""; }}
              title={tr("Remove")} className="rounded p-1 text-slate-500 hover:bg-white hover:text-red-600">
              <FiX size={14} />
            </button>
          </div>
        ) : contract.document && !removeDocument ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-800">
              <FiFileText size={14} className="shrink-0 text-red-500" />
              <span className="truncate">{contract.document.fileName}</span>
            </span>
            <span className="flex shrink-0 gap-1">
              <button type="button" onClick={() => fileRef.current?.click()}
                className="whitespace-nowrap rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-50">
                {tr("Replace")}</button>
              <button type="button" onClick={() => setRemoveDocument(true)}
                className="whitespace-nowrap rounded-lg border border-red-100 bg-white px-2.5 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-50">
                {tr("Remove")}</button>
            </span>
          </div>
        ) : (
          <button type="button" onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 px-3 py-4 text-sm font-semibold text-slate-500 hover:border-blue-300 hover:text-blue-700">
            <FiPaperclip size={14} />{" "}{tr("Attach a PDF or Word document")}</button>
        )}
        {removeDocument && !file && (
          <p className="mt-1 text-[11px] text-red-600">{tr("The attached document will be removed when you save.")}{" "}
            <button type="button" onClick={() => setRemoveDocument(false)} className="font-bold underline">{tr("Undo")}</button>
          </p>
        )}
        <input ref={fileRef} type="file" accept={ACCEPTED_DOCUMENTS} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      </Field>

      <Field label={hasDocument ? tr("Contract Text or Covering Note (optional)") : tr("Contract Text")}>
        <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}
          rows={hasDocument ? 4 : 8} className={inputCls} />
      </Field>

      <p className="text-[11px] text-slate-500">{tr("Saving sends the recipient a new link. The old link stops working, so only this version can be signed.")}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
          <FiSend size={13} /> {saving ? tr("Saving…") : tr("Save and re-send")}
        </button>
        <button type="button" onClick={onClose}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
          {tr("Cancel")}</button>
      </div>
    </div>
  );
}

const EMPTY_FORM = { title: "", recipientName: "", recipientEmail: "", content: "" };

const inputCls = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none";

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>
      {children}
    </div>
  );
}

function StatusBadge({ status }) {
  if (status === "signed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
        <FiCheckCircle size={11} />{" "}{tr("Signed")}</span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
      <FiClock size={11} />{" "}{tr("Awaiting signature")}</span>
  );
}

export default function ContractsPage() {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [sending, setSending]     = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [editingId, setEditingId]   = useState(null);
  const [file, setFile]           = useState(null);
  const fileInputRef              = useRef(null);

  const pickFile = (picked) => {
    if (!picked) return;
    const ext = picked.name.split(".").pop().toLowerCase();
    if (!["pdf", "doc", "docx"].includes(ext)) return toast.error(tr("Attach a PDF or Word document"));
    if (picked.size > MAX_DOCUMENT_BYTES) return toast.error(tr("Documents must be 10 MB or smaller"));
    setFile(picked);
  };

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const load = async () => {
    setLoading(true);
    const res = await contractAPI.list();
    if (res.success) setContracts(res.contracts || []);
    else toast.error(res.error || tr("Failed to load contracts"));
    setLoading(false);
  };

  useEffect(() => {
    const initId = window.setTimeout(load, 0);
    return () => window.clearTimeout(initId);
  }, []);

  // Signatures show up without a reload.
  useAutoRefresh(async () => {
    const res = await contractAPI.list();
    if (res.success) setContracts(res.contracts || []);
  });

  const handleSend = async () => {
    if (!form.title.trim()) return toast.error(tr("Contract title is required"));
    if (!form.recipientName.trim()) return toast.error(tr("Recipient name is required"));
    if (!form.recipientEmail.trim()) return toast.error(tr("Recipient email is required"));
    if (!form.content.trim() && !file) return toast.error(tr("Write the contract terms, attach a document, or both"));

    setSending(true);
    const res = await contractAPI.create(form, file);
    setSending(false);

    if (res.success) {
      toast.success(tr("Sent to {0} — they'll get a link to review and sign", [form.recipientEmail]));
      setForm(EMPTY_FORM);
      clearFile();
      load();
    } else {
      toast.error(res.error || tr("Failed to send contract"));
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm(tr("Cancel this contract? The signing link will stop working."))) return;
    const res = await contractAPI.remove(id);
    if (res.success) { toast.success(tr("Contract cancelled")); load(); }
    else toast.error(res.error || tr("Failed to cancel"));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <div>
        <h1 className="text-xl font-black text-slate-900">{tr("Contracts")}</h1>
        <p className="mt-1 text-sm text-slate-500">{tr("Send a contract by email — the recipient reviews and signs from anywhere, no account needed. You're notified the moment it's signed.")}</p>
      </div>

      {/* ── New contract form ───────────────────────────────────────────── */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">{tr("Send a New Contract")}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={tr("Contract Title")}>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={tr("e.g. Freelance Services Agreement")} className={inputCls} />
          </Field>
          <Field label={tr("Recipient Name")}>
            <input value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
              placeholder={tr("Full name")} className={inputCls} />
          </Field>
        </div>

        <Field label={tr("Recipient Email")}>
          <input value={form.recipientEmail} onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })}
            placeholder="name@example.com" type="email" className={inputCls} />
        </Field>

        <Field label={tr("Contract Document (PDF or Word)")}>
          {file ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <FiPaperclip size={14} className="shrink-0 text-blue-600" />
                <span className="truncate text-sm font-semibold text-slate-800">{file.name}</span>
                <span className="shrink-0 text-xs text-slate-500">{formatBytes(file.size)}</span>
              </div>
              <button type="button" onClick={clearFile} title={tr("Remove")}
                className="rounded p-1 text-slate-500 hover:bg-white hover:text-red-600">
                <FiX size={14} />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 px-3 py-4 text-sm font-semibold text-slate-500 hover:border-blue-300 hover:text-blue-700">
              <FiPaperclip size={14} />{" "}{tr("Attach a PDF or Word document")}</button>
          )}
          <input ref={fileInputRef} type="file" accept={ACCEPTED_DOCUMENTS} className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])} />
          <p className="mt-1 text-[11px] text-slate-400">{tr("The recipient can view and download it before signing. Up to 10 MB.")}</p>
        </Field>

        <Field label={file ? tr("Contract Text or Covering Note (optional)") : tr("Contract Text")}>
          <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}
            rows={file ? 4 : 8}
            placeholder={file
              ? tr("Optional: a short note shown above the attached document...")
              : tr("Paste or write the full contract text the recipient will read and sign, or attach a document above...")}
            className={inputCls} />
        </Field>

        <button type="button" onClick={handleSend} disabled={sending}
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors">
          <FiSend size={14} /> {sending ? tr("Sending…") : tr("Send for Signature")}
        </button>
      </div>

      {/* ── List ─────────────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">
          {loading ? tr("Loading…") : tr("{0} contract{1}", [contracts.length, contracts.length === 1 ? "" : "s"])}
        </p>

        {!loading && contracts.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center">
            <FiFileText size={28} className="mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-400">{tr("No contracts sent yet")}</p>
          </div>
        )}

        {contracts.map((c) => {
          const expanded = expandedId === c._id;
          const editing = editingId === c._id && c.status === "pending";
          return (
            <div key={c._id} className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-black text-slate-900">{c.title}</p>
                    <StatusBadge status={c.status} />
                    {c.document && (
                      <span title={c.document.fileName} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        <FiPaperclip size={10} />{" "}{tr("Document")}</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">{tr("To {0} ({1})", [c.recipientName, c.recipientEmail])}{c.status === "signed" && c.signedAt && tr(" · Signed {0}", [new Date(c.signedAt).toLocaleDateString(dateLocale())])}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => setExpandedId(expanded ? null : c._id)}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50">
                    {expanded ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />}{" "}{tr("View")}</button>
                  {c.status === "pending" && (
                    <button type="button" title={tr("Edit before signature")}
                      onClick={() => { setEditingId(editing ? null : c._id); setExpandedId(c._id); }}
                      className="flex items-center gap-1 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100">
                      <FiEdit2 size={12} /><span className="hidden sm:inline">{tr("Edit")}</span>
                    </button>
                  )}
                  {c.status === "pending" && (
                    <button type="button" onClick={() => handleCancel(c._id)}
                      className="rounded-lg border border-red-100 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100">
                      <FiTrash2 size={12} />
                    </button>
                  )}
                </div>
              </div>

              {expanded && editing && (
                <div className="border-t border-slate-100 p-5">
                  <EditContractForm contract={c}
                    onSaved={() => { setEditingId(null); load(); }}
                    onClose={() => setEditingId(null)} />
                </div>
              )}

              {expanded && !editing && (
                <div className="iris-print-area border-t border-slate-100 p-5">
                  {c.document && (
                    <div className="iris-no-print mb-4">
                      <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">{tr("Attached Document")}</p>
                      <DocumentRow document={c.document} fetchLinks={() => contractAPI.documentLinks(c._id)} />
                      {c.document.sha256 && (
                        <p className="mt-1.5 break-all font-mono text-[10px] text-slate-400" title={tr("SHA-256 fingerprint taken at upload")}>{tr("Fingerprint {0}", [c.document.sha256])}</p>
                      )}
                    </div>
                  )}
                  {c.content && (
                    <>
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {c.document ? tr("Covering Note") : tr("Contract Text")}
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{c.content}</p>
                    </>
                  )}

                  {c.status === "signed" && (
                    <div className="mt-5 border-t border-slate-100 pt-5">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{tr("Signature")}</p>
                      <div className="mt-2 flex items-center gap-4">
                        {c.signature && (
                          <img src={c.signature} alt={tr("Signature")} className="h-16 rounded-lg border border-slate-200 bg-white p-2" />
                        )}
                        <div>
                          <p className="text-sm font-bold text-slate-900">{c.signerName}</p>
                          <p className="text-xs text-slate-500">{tr("Signed {0}", [new Date(c.signedAt).toLocaleString(dateLocale())])}</p>
                        </div>
                      </div>
                      <div className="iris-no-print mt-4 flex flex-wrap gap-2">
                        <SignedCopyButton contractId={c._id} />
                        <button type="button" onClick={() => window.print()}
                          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                          <FiDownload size={12} />{" "}{tr("Print this page")}</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
