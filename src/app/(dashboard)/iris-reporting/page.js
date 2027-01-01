"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiChevronDown,
  FiChevronLeft, FiChevronRight, FiChevronUp, FiClock, FiDatabase, FiDownload, FiEdit2, FiEye,
  FiFileText, FiMail, FiMessageSquare, FiPlus, FiRefreshCw, FiSearch,
  FiEyeOff, FiSend, FiShield, FiSliders, FiTrash2, FiUploadCloud, FiUser, FiX,
} from "react-icons/fi";
import { toast } from "../../../components/Toast";
import { irisReportingAPI } from "../../api/irisReportingAPI";
import { userAPI } from "../../api/userAPI";
import { reportTemplateAPI } from "../../api/reportTemplateAPI";
import { tr, dateLocale } from "../../../i18n/tr";
import { HiddenList, JurisdictionBadge, LocationBar, LocationModal } from "./LocationControls";

// ─── Constants ────────────────────────────────────────────────────────────────
const TABS = ["Dashboard", "Obligations", "Approvals", "Report Pack"];

const STATUS_META = {
  planned:     { get label() { return tr("Planned"); },     color: "bg-slate-100 text-slate-600",     dot: "bg-slate-400"    },
  in_progress: { get label() { return tr("In Progress"); }, color: "bg-amber-100 text-amber-700",     dot: "bg-amber-500"    },
  completed:   { get label() { return tr("Completed"); },   color: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500"  },
  blocked:     { get label() { return tr("Blocked"); },     color: "bg-red-100 text-red-700",         dot: "bg-red-500"      },
};

const APPROVAL_META = {
  pending:      { get label() { return tr("Pending"); },      color: "text-amber-700 bg-amber-50 border-amber-200"       },
  approved:     { get label() { return tr("Approved"); },     color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
  rejected:     { get label() { return tr("Rejected"); },     color: "text-red-700 bg-red-50 border-red-200"             },
  not_required: { get label() { return tr("Not Required"); }, color: "text-slate-600 bg-slate-50 border-slate-200"       },
};

const MAT_COLOR = {
  Low:      "bg-slate-100 text-slate-600",
  Standard: "bg-blue-100 text-blue-700",
  Medium:   "bg-amber-100 text-amber-700",
  High:     "bg-orange-100 text-orange-700",
  Critical: "bg-red-100 text-red-700",
};

const EMPTY_FORM = {
  title: "", source: "", legislationRef: "", category: "Reporting",
  obligationType: "reporting", status: "planned", dueDate: "",
  owner: "", ownerEmail: "", reportType: "Statutory report", materiality: "Standard",
  approvalRequired: false, evidenceRequired: [""], approvalSteps: [], details: "",
  legislationVersion: "", ruleVersion: "1.0", reportingPeriod: "",
};

// ─── Shared UI ────────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.planned;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${m.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

function ApprovalBadge({ status }) {
  const m = APPROVAL_META[status] || APPROVAL_META.not_required;
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold ${m.color}`}>{m.label}</span>;
}

function MatBadge({ value }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${MAT_COLOR[value] || MAT_COLOR.Standard}`}>{tr(value)}</span>;
}

// ─── Report Pack table columns ────────────────────────────────────────────────
// Every column here is data the system already holds. The seven marked
// `defaultOn` are the original set, so the table looks exactly as it did until
// someone opts into more. Obligation is locked — hiding the identifier would
// leave rows you can't tell apart.
const fmtDate = (value) =>
  value ? new Date(value).toLocaleDateString(dateLocale("en-AU"), { day: "2-digit", month: "short", year: "numeric" }) : "—";

const REPORT_COLUMNS = [
  { key: "title", get label() { return tr("Obligation"); }, locked: true, cellClass: "max-w-[200px]",
    render: (r) => (
      <>
        <p className="text-sm font-black text-slate-900 truncate">{r.title}</p>
        {r.legislationRef && <p className="text-[11px] font-mono text-slate-400 truncate">{r.legislationRef}</p>}
      </>
    ) },
  { key: "source",         get label() { return tr("Source"); },        defaultOn: true, cellClass: "text-xs text-slate-600 max-w-[150px] truncate", render: (r) => r.source || "—" },
  { key: "owner",          get label() { return tr("Owner"); },         defaultOn: true, cellClass: "text-xs text-slate-600",                        render: (r) => r.owner || "—" },
  { key: "dueDate",        get label() { return tr("Due Date"); },      defaultOn: true, cellClass: "text-xs text-slate-600 whitespace-nowrap",      render: (r) => fmtDate(r.dueDate) },
  { key: "status",         get label() { return tr("Status"); },        defaultOn: true,                                                            render: (r) => <StatusBadge status={r.status} /> },
  { key: "materiality",    get label() { return tr("Materiality"); },   defaultOn: true,                                                            render: (r) => <MatBadge value={r.materiality} /> },
  { key: "evidenceFiles",  get label() { return tr("Evidence Files"); }, defaultOn: true, cellClass: "text-xs font-black text-slate-900",            render: (r) => r.evidenceFiles?.length || 0 },

  // Optional — off until the user turns them on
  { key: "legislationRef",     get label() { return tr("Legislation Ref"); },     cellClass: "text-xs font-mono text-slate-600",               render: (r) => r.legislationRef || "—" },
  { key: "category",           get label() { return tr("Category"); },            cellClass: "text-xs text-slate-600",                         render: (r) => r.category || "—" },
  { key: "obligationType",     get label() { return tr("Type"); },                cellClass: "text-xs text-slate-600 capitalize",              render: (r) => (r.obligationType || "—").replace(/_/g, " ") },
  { key: "reportType",         get label() { return tr("Report Type"); },         cellClass: "text-xs text-slate-600",                         render: (r) => r.reportType || "—" },
  { key: "reportingPeriod",    get label() { return tr("Period"); },              cellClass: "text-xs text-slate-600 whitespace-nowrap",       render: (r) => r.reportingPeriod || "—" },
  { key: "approvalStatus",     get label() { return tr("Approval"); },
    render: (r) => (r.approvalRequired ? <ApprovalBadge status={r.approvalStatus} /> : <span className="text-xs text-slate-400">—</span>) },
  { key: "evidenceRequired",   get label() { return tr("Evidence Required"); },   cellClass: "text-xs text-slate-600",                         render: (r) => r.evidenceRequired?.filter(Boolean).length || 0 },
  { key: "comments",           get label() { return tr("Comments"); },            cellClass: "text-xs text-slate-600",                         render: (r) => r.comments?.length || 0 },
  { key: "ownerEmail",         get label() { return tr("Owner Email"); },         cellClass: "text-xs text-slate-600 max-w-[180px] truncate",  render: (r) => r.ownerEmail || "—" },
  { key: "legislationVersion", get label() { return tr("Legislation Version"); }, cellClass: "text-xs text-slate-600 max-w-[160px] truncate",  render: (r) => r.legislationVersion || "—" },
  { key: "ruleVersion",        get label() { return tr("Rule Version"); },        cellClass: "text-xs text-slate-600",                         render: (r) => r.ruleVersion || "—" },
  { key: "updatedAt",          get label() { return tr("Last Updated"); },        cellClass: "text-xs text-slate-600 whitespace-nowrap",       render: (r) => fmtDate(r.updatedAt) },
];

const DEFAULT_COLUMN_KEYS = REPORT_COLUMNS.filter((c) => c.locked || c.defaultOn).map((c) => c.key);
const COLUMN_STORAGE_KEY = "iris.reportPackColumns";

function StatCard({ label, value, sub, icon: Icon, tone }) {
  const tones = {
    blue:    { bg: "bg-blue-50",    text: "text-blue-700"    },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-700" },
    amber:   { bg: "bg-amber-50",   text: "text-amber-700"   },
    red:     { bg: "bg-red-50",     text: "text-red-700"     },
    slate:   { bg: "bg-slate-50",   text: "text-slate-700"   },
  };
  const t = tones[tone] || tones.slate;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</p>
          <p className={`mt-2 text-3xl font-black ${t.text}`}>{value ?? "—"}</p>
          {sub && <p className="mt-1 text-xs font-medium text-slate-400">{sub}</p>}
        </div>
        <div className={`rounded-lg p-2.5 ${t.bg}`}><Icon size={16} className={t.text} /></div>
      </div>
    </div>
  );
}

function ProgressBar({ value, color = "bg-blue-600" }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

function Tab({ label, active, onClick, count }) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-all whitespace-nowrap ${
        active ? "border-blue-700 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-900"
      }`}>
      {label}
      {count !== undefined && (
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${active ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"}`}>{count}</span>
      )}
    </button>
  );
}

// ─── Obligation Form ──────────────────────────────────────────────────────────
function ObligationForm({ form, setForm, onSubmit, saving, onCancel, editId, pendingFiles, setPendingFiles, legislationLibrary, members }) {
  const dropRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [legSearch, setLegSearch] = useState("");
  const [showLegDropdown, setShowLegDropdown] = useState(false);
  const legRef = useRef(null);

  // Filter library by search term
  const filteredLib = useMemo(() => {
    if (!legSearch.trim()) return legislationLibrary;
    const q = legSearch.toLowerCase();
    return legislationLibrary.filter(
      (l) => l.ref.toLowerCase().includes(q) || l.title.toLowerCase().includes(q) || l.source.toLowerCase().includes(q)
    );
  }, [legSearch, legislationLibrary]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => { if (legRef.current && !legRef.current.contains(e.target)) setShowLegDropdown(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selectLegRef = (item) => {
    setForm({
      ...form,
      legislationRef:   item.ref,
      source:           item.source,
      category:         item.category,
      obligationType:   item.obligationType,
      materiality:      item.defaultMateriality,
      // Auto-require approval for Critical/High
      approvalRequired: ["Critical", "High"].includes(item.defaultMateriality) ? true : form.approvalRequired,
    });
    setLegSearch(item.ref);
    setShowLegDropdown(false);
  };

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList).filter((f) => f.size <= 10 * 1024 * 1024);
    const oversize = Array.from(fileList).length - incoming.length;
    if (oversize > 0) toast.error(tr("{0} file(s) skipped — max 10 MB each", [oversize]));
    setPendingFiles((prev) => {
      // Deduplicate by name+size
      const existing = new Set(prev.map((f) => `${f.name}-${f.size}`));
      return [...prev, ...incoming.filter((f) => !existing.has(`${f.name}-${f.size}`))];
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-black text-slate-900">{editId ? tr("Edit Obligation") : tr("New Obligation")}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{tr("Capture the reporting requirement, source legislation, owner and evidence needs.")}</p>
        </div>
        <button type="button" onClick={onCancel} className="text-slate-400 hover:text-slate-600"><FiX size={18} /></button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Obligation Title *")}</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder={tr("e.g. Annual Financial Statements — FMA s.51")}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Source Legislation")}</label>
          <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}
            placeholder={tr("e.g. Financial Management Act 1994 (Vic)")}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Legislation Reference")}</label>
          {/* Searchable dropdown from the pre-loaded FMA / SD / AASB library */}
          <div className="relative" ref={legRef}>
            <input
              value={legSearch || form.legislationRef}
              onChange={(e) => { setLegSearch(e.target.value); setShowLegDropdown(true); setForm({ ...form, legislationRef: e.target.value }); }}
              onFocus={() => setShowLegDropdown(true)}
              placeholder={tr("Search or type (e.g. SD 4.2.1, FMA s.51)")}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
            />
            {showLegDropdown && filteredLib.length > 0 && (
              <div className="absolute z-[300] left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto">
                {filteredLib.slice(0, 20).map((item) => (
                  <button key={item.ref} type="button"
                    onClick={() => selectLegRef(item)}
                    className="w-full text-left px-3 py-2.5 hover:bg-blue-50 transition-colors border-b border-slate-50 last:border-0">
                    <span className="text-xs font-black text-blue-700 block">{item.ref}</span>
                    <span className="text-[11px] text-slate-600 truncate block">{item.title}</span>
                    <span className="text-[10px] text-slate-400">{item.source}</span>
                  </button>
                ))}
                {filteredLib.length === 0 && (
                  <p className="px-3 py-3 text-xs text-slate-400 italic">{tr("No matches — type your own reference")}</p>
                )}
              </div>
            )}
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Category")}</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none">
            {["Reporting","Legislation","Policy","Accounting standard","Compliance","Other"].map((c) => <option key={c} value={c}>{tr(c)}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Obligation Type")}</label>
          <select value={form.obligationType} onChange={(e) => setForm({ ...form, obligationType: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none">
            {["statutory_reporting","compliance_review","disclosure_pack","audit_evidence","reporting","approval","other"].map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1.5">{tr("Owner")}{form.ownerEmail && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                <FiMail size={9} />{" "}{tr("reminders enabled")}</span>
            )}
          </label>
          <AssigneeAutocomplete
            value={form.owner}
            members={members}
            placeholder={tr("e.g. Chief Finance Officer, or search team member")}
            onChange={(val) => setForm({ ...form, owner: val, ownerEmail: "" })}
            onSelectMember={(m) => setForm({ ...form, owner: m.name || m.email, ownerEmail: m.email || "" })}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Due Date")}</label>
          <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Status")}</label>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none">
            <option value="planned">{tr("Planned")}</option>
            <option value="in_progress">{tr("In Progress")}</option>
            <option value="completed">{tr("Completed")}</option>
            <option value="blocked">{tr("Blocked")}</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Materiality")}</label>
          <select value={form.materiality} onChange={(e) => setForm({ ...form, materiality: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none">
            {["Low","Standard","Medium","High","Critical"].map((m) => <option key={m} value={m}>{tr(m)}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Report Type")}</label>
          <input value={form.reportType} onChange={(e) => setForm({ ...form, reportType: e.target.value })}
            placeholder={tr("e.g. Financial statements")}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Reporting Period")}</label>
          <input value={form.reportingPeriod} onChange={(e) => setForm({ ...form, reportingPeriod: e.target.value })}
            placeholder={tr("e.g. FY2025-26")}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Legislation Version")}</label>
          <input value={form.legislationVersion} onChange={(e) => setForm({ ...form, legislationVersion: e.target.value })}
            placeholder={tr("e.g. FMA 1994 — 2018 Amendment")}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none" />
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
          <input type="checkbox" id="approvalRequired" checked={form.approvalRequired}
            onChange={(e) => setForm({ ...form, approvalRequired: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-blue-700" />
          <label htmlFor="approvalRequired" className="text-sm font-medium text-slate-700">{tr("Approval workflow required")}</label>
        </div>
      </div>

      {form.approvalRequired && (
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-2 block">{tr("Approval Steps")}</label>
          <div className="space-y-2">
            {form.approvalSteps.map((step, i) => (
              <div key={step._id || `new-${i}`} className="flex gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-black text-slate-500">
                  {i + 1}
                </span>
                <input value={step.stepName || ""}
                  onChange={(e) => { const n = [...form.approvalSteps]; n[i] = { ...n[i], stepName: e.target.value }; setForm({ ...form, approvalSteps: n }); }}
                  placeholder={tr("Step name (e.g. CFO Review)")}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                <AssigneeAutocomplete
                  value={step.assignedTo || ""}
                  members={members}
                  onChange={(val) => { const n = [...form.approvalSteps]; n[i] = { ...n[i], assignedTo: val }; setForm({ ...form, approvalSteps: n }); }}
                />
                {step.status && step.status !== "pending" && (
                  <span className="shrink-0 self-center"><ApprovalBadge status={step.status} /></span>
                )}
                <button type="button"
                  onClick={() => { const n = form.approvalSteps.filter((_, idx) => idx !== i); setForm({ ...form, approvalSteps: n }); }}
                  className="rounded-lg border border-slate-200 bg-white px-3 text-sm text-red-500 hover:bg-red-50">
                  <FiX size={14} />
                </button>
              </div>
            ))}
            {form.approvalSteps.length === 0 && (
              <p className="text-xs text-amber-600 italic">{tr("No approval steps yet — this obligation can never be marked Completed until at least one step is added and approved.")}</p>
            )}
          </div>
          <button type="button"
            onClick={() => setForm({ ...form, approvalSteps: [...form.approvalSteps, { stepName: "", assignedTo: "" }] })}
            className="mt-2 flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900">
            <FiPlus size={12} />{" "}{tr("Add approval step")}</button>
        </div>
      )}

      <div>
        <label className="text-xs font-semibold text-slate-600 mb-1 block">{tr("Details / Context")}</label>
        <textarea value={form.details} rows={3} onChange={(e) => setForm({ ...form, details: e.target.value })}
          placeholder={tr("Describe the obligation, specific requirements and context...")}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 outline-none resize-none" />
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 mb-2 block">{tr("Evidence Requirements")}</label>
        <div className="space-y-2">
          {form.evidenceRequired.map((item, i) => (
            <div key={i} className="flex gap-2">
              <input value={item}
                onChange={(e) => { const n = [...form.evidenceRequired]; n[i] = e.target.value; setForm({ ...form, evidenceRequired: n }); }}
                placeholder={tr("Evidence item {0}", [i + 1])}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 outline-none" />
              <button type="button"
                onClick={() => { const n = form.evidenceRequired.filter((_, idx) => idx !== i); setForm({ ...form, evidenceRequired: n.length ? n : [""] }); }}
                className="rounded-lg border border-slate-200 bg-white px-3 text-sm text-red-500 hover:bg-red-50">
                <FiX size={14} />
              </button>
            </div>
          ))}
        </div>
        <button type="button"
          onClick={() => setForm({ ...form, evidenceRequired: [...form.evidenceRequired, ""] })}
          className="mt-2 flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900">
          <FiPlus size={12} />{" "}{tr("Add evidence item")}</button>
      </div>

      {/* ── Document Upload Section ──────────────────────────────────────── */}
      <div>
        <label className="text-xs font-semibold text-slate-600 mb-2 block">{tr("Attach Supporting Documents")}<span className="ml-2 font-normal text-slate-400">{tr("(PDF, Word, Excel, Images, ZIP — max 10 MB each)")}</span>
        </label>

        {/* Drop zone */}
        <div
          ref={dropRef}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`relative rounded-xl border-2 border-dashed transition-colors ${
            dragging ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-white hover:border-blue-400 hover:bg-blue-50/40"
          }`}
        >
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 py-6 px-4 text-center">
            <FiUploadCloud size={28} className={dragging ? "text-blue-600" : "text-slate-400"} />
            <div>
              <p className="text-sm font-semibold text-slate-700">
                {dragging ? tr("Drop files here") : tr("Drag & drop files, or click to browse")}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">{tr("All files will be uploaded when you save the obligation")}</p>
            </div>
            <input
              type="file"
              multiple
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip,.csv"
              onChange={(e) => { if (e.target.files) addFiles(e.target.files); }}
            />
          </label>
        </div>

        {/* Pending file list */}
        {pendingFiles.length > 0 && (
          <div className="mt-3 space-y-2">
            <p className="text-xs font-bold text-slate-500">{tr(pendingFiles.length > 1 ? "{0} files" : "{0} file", [pendingFiles.length])}{" "}{tr("queued for upload")}</p>
            {pendingFiles.map((file, idx) => {
              const ext = file.name.split(".").pop()?.toLowerCase();
              const iconColor =
                ext === "pdf" ? "text-red-500" :
                ["doc","docx"].includes(ext) ? "text-blue-600" :
                ["xls","xlsx"].includes(ext) ? "text-emerald-600" :
                ["png","jpg","jpeg"].includes(ext) ? "text-violet-500" : "text-slate-400";
              return (
                <div key={`${file.name}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <FiFileText size={14} className={`${iconColor} shrink-0`} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">{file.name}</p>
                      <p className="text-[11px] text-slate-400">{(file.size / 1024).toFixed(1)}{" "}{tr("KB")}</p>
                    </div>
                  </div>
                  <button type="button"
                    onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="ml-2 shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                    <FiX size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
        <button type="submit" disabled={saving}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors">
          {saving ? tr("Saving…") : editId ? tr("Update Obligation") : tr("Create Obligation")}
        </button>
        <button type="button" onClick={onCancel}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">{tr("Cancel")}</button>
      </div>
    </form>
  );
}

// ─── Assignee Autocomplete — search workspace members by name/email ───────────
function AssigneeAutocomplete({ value, onChange, onSelectMember, members = [], placeholder }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const filtered = useMemo(() => {
    const q = (value || "").trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      (m.name || "").toLowerCase().includes(q) || (m.email || "").toLowerCase().includes(q)
    );
  }, [value, members]);

  return (
    <div className="relative flex-1" ref={ref}>
      <input
        value={value || ""}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder || tr("Search team member or type a name")}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 outline-none"
      />
      {open && filtered.length > 0 && (
        <div className="absolute z-[300] left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
          {filtered.slice(0, 8).map((m) => (
            <button key={m._id} type="button"
              onClick={() => {
                if (onSelectMember) onSelectMember(m);
                else onChange(m.name || m.email);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-blue-50 transition-colors">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-black text-blue-700">
                {(m.name || m.email || "?").slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-slate-800">{m.name || m.email}</span>
                {m.role && <span className="block truncate text-[11px] text-slate-400 capitalize">{tr(m.role)}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Evidence file access ─────────────────────────────────────────────────────
// Files are fetched through the API as short-lived signed links. Opening the
// stored URL directly broke for PDFs (Cloudinary blocks them on public image
// URLs) and left every file permanently public to anyone holding the link.
const dataUrlToBlobUrl = (dataUrl) => {
  const [meta, base64] = dataUrl.split(",");
  const mime = (meta.match(/data:([^;]+)/) || [])[1] || "application/octet-stream";
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
};

async function accessEvidence(requirementId, file, mode) {
  // A tab opened after an await is treated as an unrequested pop-up and
  // blocked, so for viewing it is opened now, while the click still counts,
  // and pointed at the file once the link arrives.
  const tab = mode === "view" ? window.open("", "_blank") : null;
  if (tab) tab.document.title = "Opening…";

  const res = await irisReportingAPI.getEvidenceLinks(requirementId, file._id);
  const links = res.data?.file;
  if (!res.success || !links) {
    if (tab) tab.close();
    toast.error(res.error || tr("Could not open that file"));
    return;
  }

  const href = links.dataUrl
    ? dataUrlToBlobUrl(links.dataUrl)
    : mode === "view" ? links.viewUrl : links.downloadUrl;

  if (tab) {
    tab.opener = null;
    tab.location.href = href;
    return;
  }

  const a = document.createElement("a");
  a.href = href;
  a.download = file.fileName || "evidence";
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// ─── Obligation Card ──────────────────────────────────────────────────────────
function ObligationCard({
  item, onEdit, onDelete, onUpload, onDeleteFile,
  uploading, onApproveStep, onAddComment, onDeleteComment, onSetApplicability,
}) {
  const [expanded,      setExpanded]      = useState(false);
  const [activeSection, setActiveSection] = useState("evidence"); // evidence | comments | approval
  const [commentText,   setCommentText]   = useState("");
  const [submitting,    setSubmitting]    = useState(false);

  const overdue = item.dueDate && new Date(item.dueDate) < new Date() && item.status !== "completed";
  // Unique ID for the hidden file input — avoids ref issues on re-render
  const inputId = `file-upload-${item._id}`;

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmitting(true);
    await onAddComment(item._id, commentText.trim());
    setCommentText("");
    setSubmitting(false);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Capture the input ref BEFORE any async work so we can reset it after
    const input = e.target;
    await onUpload(item._id, file);
    // Reset input after upload completes — never before — so the File object
    // stays valid for the entire duration of the multipart request.
    input.value = "";
  };

  return (
    <div className={`rounded-2xl border shadow-sm overflow-hidden transition-all ${overdue ? "border-red-200 bg-red-50/30" : "border-slate-200 bg-white"}`}>

      {/* ── Clickable summary row — click anywhere to expand ─────────────── */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="w-full text-left cursor-pointer"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 p-5">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <StatusBadge status={item.status} />
              <MatBadge value={item.materiality} />
              {item.jurisdiction && <JurisdictionBadge code={item.jurisdiction} />}
              {item.applicability === "include" && (
                <span className="inline-flex items-center rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-700">{tr("Shown by you")}</span>
              )}
              {item.approvalRequired && <ApprovalBadge status={item.approvalStatus || "pending"} />}
              {overdue && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-bold text-red-700">
                  <FiAlertTriangle size={10} />{" "}{tr("Overdue")}</span>
              )}
              {(item.evidenceFiles?.length > 0) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-600">
                  <FiFileText size={10} />{" "}{tr(item.evidenceFiles.length > 1 ? "{0} files" : "{0} file", [item.evidenceFiles.length])}
                </span>
              )}
            </div>
            <h3 className="text-sm font-black text-slate-900 leading-snug">{item.title}</h3>
            {item.legislationRef && (
              <p className="text-xs font-mono text-blue-500 mt-0.5">{item.legislationRef}</p>
            )}
            {!expanded && item.details && (
              <p className="text-xs text-slate-400 mt-1 truncate">{item.details}</p>
            )}
          </div>
          {/* Right: expand indicator + action buttons */}
          <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
            <span className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
              expanded ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-slate-50 text-slate-500 hover:border-blue-200 hover:text-blue-600"
            }`}
              onClick={() => setExpanded((v) => !v)}>
              {expanded ? <><FiChevronUp size={13} />{" "}{tr("Collapse")}</> : <><FiChevronDown size={13} />{" "}{tr("View All")}</>}
            </span>
            {onSetApplicability && (
              <button onClick={() => onSetApplicability(item, item.applicability === "include" ? "auto" : "exclude")}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 transition-colors"
                title={item.applicability === "include" ? tr("Follow my location again") : tr("Not applicable to us: hide it")}
                aria-label={item.applicability === "include" ? tr("Follow my location again") : tr("Not applicable to us: hide it")}>
                <FiEyeOff size={14} />
              </button>
            )}
            <button onClick={() => onEdit(item)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 transition-colors" title={tr("Edit obligation")}>
              <FiEdit2 size={14} />
            </button>
            <button onClick={() => onDelete(item)}
              className="rounded-lg border border-red-100 bg-white p-2 text-red-400 hover:border-red-300 hover:bg-red-50 hover:text-red-600 transition-colors" title={tr("Delete obligation")}>
              <FiTrash2 size={14} />
            </button>
          </div>
        </div>

        {/* ── Always-visible summary meta strip ─────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-5 pb-4 border-t border-slate-100 pt-3">
          {[
            { label: tr("Source"),   value: item.source || "—" },
            { label: tr("Owner"),    value: item.owner  || "—" },
            { label: tr("Due Date"), value: item.dueDate
                ? new Date(item.dueDate).toLocaleDateString(dateLocale("en-AU"), { day:"2-digit", month:"short", year:"numeric" })
                : tr("Not set"), red: overdue },
            { label: tr("Period"),   value: item.reportingPeriod || "—" },
          ].map(({ label, value, red }) => (
            <div key={label}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
              <p className={`text-xs font-semibold mt-0.5 truncate ${red ? "text-red-600" : "text-slate-700"}`}>{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Expanded body ────────────────────────────────────────────────── */}
      {expanded && (
        <div className="border-t border-slate-100">

          {/* Full field grid — ALL obligation fields visible when expanded */}
          <div className="px-5 pt-4 pb-3 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
            {[
              { label: tr("Category"),          value: item.category || "—"           },
              { label: tr("Obligation Type"),   value: (item.obligationType || "—").replace(/_/g, " ") },
              { label: tr("Report Type"),       value: item.reportType || "—"         },
              { label: tr("Legislation Ver."),  value: item.legislationVersion || "—" },
              { label: tr("Rule Version"),      value: item.ruleVersion || "—"        },
              { label: tr("Approval Required"), value: item.approvalRequired ? tr("Yes") : tr("No") },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
                <p className="text-xs font-semibold text-slate-700 mt-0.5 capitalize">{tr(value)}</p>
              </div>
            ))}
          </div>

          {/* Details */}
          {item.details && (
            <div className="px-5 pb-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">{tr("Details / Context")}</p>
              <p className="text-sm text-slate-600 leading-relaxed">{item.details}</p>
            </div>
          )}

          {/* Required evidence chips */}
          {item.evidenceRequired?.filter(Boolean).length > 0 && (
            <div className="px-5 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">{tr("Required Evidence")}</p>
              <div className="flex flex-wrap gap-2">
                {item.evidenceRequired.filter(Boolean).map((ev, i) => (
                  <span key={i} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700">{ev}</span>
                ))}
              </div>
            </div>
          )}

          {/* Section switcher */}
          <div className="flex border-t border-slate-100 bg-slate-50">
            {[
              { key: "evidence", label: tr("Evidence ({0})", [item.evidenceFiles?.length || 0]) },
              { key: "comments", label: tr("Comments ({0})", [item.comments?.length || 0]) },
              ...(item.approvalRequired
                ? [{ key: "approval", label: tr("Approval ({0})", [item.approvalSteps?.length || 0]) }]
                : []),
            ].map(({ key, label }) => (
              <button key={key} onClick={() => setActiveSection(key)}
                className={`px-4 py-2.5 text-xs font-bold transition-colors ${
                  activeSection === key
                    ? "border-b-2 border-blue-700 text-blue-700 bg-white"
                    : "text-slate-500 hover:text-slate-900"
                }`}>
                {label}
              </button>
            ))}
          </div>

          {/* ── Evidence Files section ───────────────────────────────────── */}
          {activeSection === "evidence" && (
            <div className="px-5 py-4">
              {/* Upload button — uses label+id, never .click() */}
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-slate-600">
                  {item.evidenceFiles?.length
                    ? tr("{0} file{1} attached", [item.evidenceFiles.length, item.evidenceFiles.length > 1 ? "s" : ""])
                    : tr("No files attached yet")}
                </p>
                <label htmlFor={inputId}
                  className={`flex items-center gap-1.5 cursor-pointer rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors ${uploading === item._id ? "opacity-60 pointer-events-none" : ""}`}>
                  <FiUploadCloud size={13} />
                  {uploading === item._id ? tr("Uploading…") : tr("Attach Document")}
                </label>
                <input
                  id={inputId}
                  type="file"
                  className="hidden"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip,.csv"
                  onChange={handleFileChange}
                  disabled={uploading === item._id}
                />
              </div>

              {/* Accepted file types hint */}
              <p className="text-[11px] text-slate-400 mb-3">{tr("Accepted: PDF, Word, Excel, Images, ZIP, CSV — max 10 MB")}</p>

              {item.evidenceFiles?.length > 0 ? (
                <div className="space-y-2">
                  {item.evidenceFiles.map((file) => {
                    const ext = file.fileName.split(".").pop()?.toLowerCase();
                    const iconColor =
                      ext === "pdf" ? "text-red-500" :
                      ["doc","docx"].includes(ext) ? "text-blue-600" :
                      ["xls","xlsx"].includes(ext) ? "text-emerald-600" :
                      ["png","jpg","jpeg"].includes(ext) ? "text-violet-500" : "text-slate-400";
                    return (
                      <div key={file._id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 hover:border-slate-300 transition-colors">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <FiFileText size={15} className={`${iconColor} shrink-0`} />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">{file.fileName}</p>
                            <p className="text-[11px] text-slate-400">
                              {(file.fileSize / 1024).toFixed(1)}{" "}{tr("KB")}{" · "}
                              {new Date(file.uploadedAt).toLocaleDateString(dateLocale("en-AU"), { day:"2-digit", month:"short", year:"numeric" })}
                              {file.uploadedBy && file.uploadedBy !== "System" && ` · ${file.uploadedBy}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-1 shrink-0 ml-2">
                          <button onClick={() => accessEvidence(item._id, file, "view")}
                            className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100 transition-colors">
                            <FiEye size={11} />{" "}{tr("View")}</button>
                          <button onClick={() => accessEvidence(item._id, file, "download")}
                            title={tr("Download")}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition-colors">
                            <FiDownload size={11} />
                          </button>
                          <button onClick={() => onDeleteFile(item._id, file._id)}
                            className="rounded-lg border border-red-100 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-100 transition-colors">
                            <FiTrash2 size={11} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 py-8 text-center">
                  <FiUploadCloud size={24} className="text-slate-300 mb-2" />
                  <p className="text-xs font-semibold text-slate-400">{tr("Click “Attach Document” to upload evidence")}</p>
                </div>
              )}
            </div>
          )}

          {/* ── Comments section ─────────────────────────────────────────── */}
          {activeSection === "comments" && (
            <div className="px-5 py-4 space-y-3">
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {item.comments?.length > 0 ? item.comments.map((c) => (
                  <div key={c._id} className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5">
                    <div className="h-6 w-6 shrink-0 rounded-full bg-blue-100 flex items-center justify-center">
                      <FiUser size={11} className="text-blue-700" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-slate-500">
                        {c.authorName}
                        {" · "}
                        {new Date(c.createdAt).toLocaleDateString(dateLocale("en-AU"), { day:"2-digit", month:"short" })}
                      </p>
                      <p className="text-xs text-slate-800 mt-0.5">{c.text}</p>
                    </div>
                    <button onClick={() => onDeleteComment(item._id, c._id)}
                      className="text-slate-300 hover:text-red-500 transition-colors shrink-0 mt-0.5">
                      <FiX size={12} />
                    </button>
                  </div>
                )) : (
                  <p className="text-xs text-slate-400 italic text-center py-4">{tr("No comments yet.")}</p>
                )}
              </div>
              <form onSubmit={handleComment} className="flex gap-2 pt-1 border-t border-slate-100">
                <input value={commentText} onChange={(e) => setCommentText(e.target.value)}
                  placeholder={tr("Add a reviewer note or comment…")}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-500 outline-none" />
                <button type="submit" disabled={!commentText.trim() || submitting}
                  className="rounded-lg bg-blue-700 px-3 py-2 text-white disabled:opacity-40 hover:bg-blue-800 transition-colors">
                  <FiSend size={13} />
                </button>
              </form>
            </div>
          )}

          {/* ── Approval steps section ───────────────────────────────────── */}
          {activeSection === "approval" && item.approvalRequired && (
            <div className="px-5 py-4 space-y-2">
              {item.approvalSteps?.length > 0 ? item.approvalSteps.map((step, idx) => (
                <div key={step._id}
                  className={`flex items-center justify-between rounded-xl border p-3 ${
                    step.status === "approved" ? "border-emerald-200 bg-emerald-50" :
                    step.status === "rejected" ? "border-red-200 bg-red-50" : "border-slate-200 bg-white"
                  }`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-black ${
                      step.status === "approved" ? "bg-emerald-600 text-white" :
                      step.status === "rejected" ? "bg-red-600 text-white" : "bg-slate-200 text-slate-600"
                    }`}>{idx + 1}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 truncate">{step.stepName}</p>
                      {step.assignedTo && <p className="text-[11px] text-slate-500">{step.assignedTo}</p>}
                      {step.notes && <p className="text-[11px] italic text-slate-500">&ldquo;{step.notes}&rdquo;</p>}
                    </div>
                  </div>
                  <div className="shrink-0 ml-2">
                    {step.status === "pending" ? (
                      <div className="flex gap-1.5">
                        <button onClick={() => onApproveStep(item._id, step._id, "approved")}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100">{tr("Approve")}</button>
                        <button onClick={() => onApproveStep(item._id, step._id, "rejected")}
                          className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100">{tr("Reject")}</button>
                      </div>
                    ) : (
                      <ApprovalBadge status={step.status} />
                    )}
                  </div>
                </div>
              )) : (
                <p className="text-xs text-slate-400 italic text-center py-4">{tr("No approval steps configured. Add steps when editing this obligation.")}</p>
              )}
            </div>
          )}

        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function IrisReportingPage() {
  const [activeTab,    setActiveTab]    = useState("Dashboard");
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);
  const [error,        setError]        = useState(null);
  const [data,         setData]         = useState(null);
  const [showForm,     setShowForm]     = useState(false);
  const [editId,       setEditId]       = useState(null);
  const [form,         setForm]         = useState(EMPTY_FORM);
  const [saving,       setSaving]       = useState(false);
  const [uploadingId,  setUploadingId]  = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchQuery,  setSearchQuery]  = useState("");
  const [page,         setPage]         = useState(1);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [legLibrary,   setLegLibrary]   = useState([]);
  const [members,      setMembers]      = useState([]);
  const [ruleWarnings, setRuleWarnings] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting,     setDeleting]     = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showLocation,    setShowLocation]    = useState(false);
  const [showHidden,      setShowHidden]      = useState(false);
  const [applicabilityBusy, setApplicabilityBusy] = useState("");
  const [importing,       setImporting]       = useState(false);
  const [reportSearch,    setReportSearch]    = useState("");
  const [selectedReportIds, setSelectedReportIds] = useState(() => new Set());
  const [showCustomReport, setShowCustomReport]   = useState(false);

  // Which Report Pack columns are shown. Starts as the original seven and is
  // remembered per browser, so a chosen layout survives a reload.
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(DEFAULT_COLUMN_KEYS);
  const [columnMenuOpen, setColumnMenuOpen] = useState(false);
  const columnMenuRef = useRef(null);

  const restoreColumns = useCallback(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(COLUMN_STORAGE_KEY) || "null");
      if (!Array.isArray(saved)) return;
      // Drop any keys from an older version of this list before trusting it.
      const known = saved.filter((key) => REPORT_COLUMNS.some((c) => c.key === key));
      if (known.length) setVisibleColumnKeys(known);
    } catch {
      /* corrupt or unavailable storage — keep the defaults */
    }
  }, []);

  useEffect(() => {
    if (!columnMenuOpen) return;
    const onClickOutside = (e) => {
      if (columnMenuRef.current && !columnMenuRef.current.contains(e.target)) setColumnMenuOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [columnMenuOpen]);

  const persistColumns = (keys) => {
    try { localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(keys)); } catch { /* non-fatal */ }
  };

  const toggleColumn = (key) => {
    setVisibleColumnKeys((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      persistColumns(next);
      return next;
    });
  };

  const resetColumns = () => {
    setVisibleColumnKeys(DEFAULT_COLUMN_KEYS);
    persistColumns(DEFAULT_COLUMN_KEYS);
  };

  // Ordered by the definition list, not by the order they were switched on.
  const activeColumns = useMemo(
    () => REPORT_COLUMNS.filter((c) => c.locked || visibleColumnKeys.includes(c.key)),
    [visibleColumnKeys]
  );
  const [templates,        setTemplates]        = useState([]);
  const [uploadingTemplate, setUploadingTemplate] = useState(false);
  const [generatingTemplateId, setGeneratingTemplateId] = useState(null);
  const [previewData, setPreviewData] = useState(null); // result of generateFromTemplate, shown in TemplatePreviewModal
  const [deleteTemplateTarget, setDeleteTemplateTarget] = useState(null);
  const [deletingTemplate, setDeletingTemplate] = useState(false);

  const PAGE_SIZE = 10;

  const summary      = useMemo(() => data?.summary      || null, [data]);
  const requirements = useMemo(() => data?.requirements || [],   [data]);
  const hiddenItems  = useMemo(() => data?.hidden       || [],   [data]);
  const applicableLibrary = useMemo(() => legLibrary.filter((i) => i.applies !== false), [legLibrary]);

  const filtered = useMemo(() => {
    let list = requirements;
    if (filterStatus === "overdue") {
      list = list.filter((r) => r.dueDate && new Date(r.dueDate) < new Date() && r.status !== "completed");
    } else if (filterStatus !== "all") {
      list = list.filter((r) => r.status === filterStatus);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((r) =>
        (r.title || "").toLowerCase().includes(q) ||
        (r.owner || "").toLowerCase().includes(q) ||
        (r.legislationRef || "").toLowerCase().includes(q) ||
        (r.source || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [requirements, filterStatus, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const pendingApprovals = useMemo(() =>
    requirements.filter((r) => r.approvalRequired && (!r.approvalStatus || r.approvalStatus === "pending")),
  [requirements]);

  const reportFiltered = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    if (!q) return requirements;
    return requirements.filter((r) =>
      (r.title || "").toLowerCase().includes(q) ||
      (r.owner || "").toLowerCase().includes(q) ||
      (r.legislationRef || "").toLowerCase().includes(q) ||
      (r.source || "").toLowerCase().includes(q)
    );
  }, [requirements, reportSearch]);

  const selectedReportItems = useMemo(
    () => requirements.filter((r) => selectedReportIds.has(r._id)),
    [requirements, selectedReportIds]
  );

  const toggleReportSelection = (id) => {
    setSelectedReportIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedReportIds((prev) => {
      const allVisible = reportFiltered.every((r) => prev.has(r._id));
      const next = new Set(prev);
      if (allVisible) reportFiltered.forEach((r) => next.delete(r._id));
      else reportFiltered.forEach((r) => next.add(r._id));
      return next;
    });
  };

  // ── Deep-link support for the AI assistant (?tab=&filter=&search=) ─────────
  // Read once on mount — plain window.location, not useSearchParams, so this
  // page (already fully client-rendered) doesn't need a Suspense boundary.
  const applyDeepLink = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    const filter = params.get("filter");
    const search = params.get("search");
    if (tab) setActiveTab(tab.replace(/\+/g, " "));
    if (filter) setFilterStatus(filter);
    if (search) setSearchQuery(search);
  }, []);

  // ── Deep-link "generate a report" request (?autoSelect=) — needs the
  // obligations loaded first, so loadData calls this with them, and it clears
  // the URL param once handled so it doesn't re-trigger on later refreshes ──
  const applyAutoSelect = useCallback((loaded) => {
    if (!loaded.length) return;
    const params = new URLSearchParams(window.location.search);
    const autoSelect = params.get("autoSelect");
    if (!autoSelect) return;

    const matches =
      autoSelect === "all" ? loaded :
      autoSelect === "overdue" ? loaded.filter((r) => r.dueDate && new Date(r.dueDate) < new Date() && r.status !== "completed") :
      loaded.filter((r) => r.status === autoSelect);

    setActiveTab("Report Pack");
    setSelectedReportIds(new Set(matches.map((r) => r._id)));
    setShowCustomReport(true);
    window.history.replaceState({}, "", window.location.pathname);
  }, []);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    // Fetch overview, legislation library, workspace members, and report templates in parallel
    const [overviewRes, libRes, membersRes, templatesRes] = await Promise.all([
      irisReportingAPI.getOverview(),
      irisReportingAPI.getLegislationLibrary(),
      userAPI.getWorkspaceUsers({ limit: 100 }),
      reportTemplateAPI.listTemplates(),
    ]);

    if (overviewRes.success) {
      setData(overviewRes.data);
      applyAutoSelect(overviewRes.data?.requirements || []);
    } else setError(overviewRes.error || tr("Unable to load IRIS reporting data"));

    if (libRes.success && Array.isArray(libRes.data?.library)) {
      setLegLibrary(libRes.data.library);
    }

    if (membersRes.success) setMembers(membersRes.users);
    if (templatesRes.success) setTemplates(templatesRes.templates);

    setLoading(false);
    setRefreshing(false);
  }, [applyAutoSelect]);

  // Runs once on mount, behind the loading screen.
  useEffect(() => {
    const initId = window.setTimeout(() => {
      restoreColumns();
      applyDeepLink();
      loadData();
    }, 0);
    return () => window.clearTimeout(initId);
  }, [restoreColumns, applyDeepLink, loadData]);

  const resetForm = () => { setForm(EMPTY_FORM); setEditId(null); setShowForm(false); setPendingFiles([]); setRuleWarnings([]); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setRuleWarnings([]);
    const payload = {
      ...form,
      evidenceRequired: form.evidenceRequired.filter(Boolean),
      approvalSteps: form.approvalRequired
        ? form.approvalSteps
            .filter((s) => s.stepName?.trim())
            .map((s, i) => ({ ...s, order: i + 1 }))
        : [],
    };

    // Dry-run validation to surface warnings before saving
    const validation = await irisReportingAPI.validateRequirement(payload, editId || null);
    if (validation.success && validation.warnings?.length) {
      setRuleWarnings(validation.warnings);
    }

    const res = editId
      ? await irisReportingAPI.updateRequirement(editId, payload)
      : await irisReportingAPI.createRequirement(payload);

    if (res.success) {
      const targetId = res.requirementId || editId;
      if (pendingFiles.length > 0 && targetId) {
        setUploadingId(targetId);
        for (const file of pendingFiles) {
          const uploadRes = await irisReportingAPI.uploadEvidenceFile(targetId, file);
          if (!uploadRes.success) toast.error(tr("Failed to upload {0}", [file.name]));
        }
        setUploadingId(null);
      }
      toast.success(editId ? tr("Obligation updated") : tr("Obligation created"));
      await loadData(true);
      resetForm();
    } else {
      // Business rule error from backend — show it clearly
      toast.error(res.error || tr("Failed to save"));
      setRuleWarnings((prev) => res.error ? [res.error, ...prev] : prev);
    }
    setSaving(false);
  };

  // Hide an obligation as not applicable, show one anyway, or follow the location again.
  const handleSetApplicability = async (item, mode) => {
    setApplicabilityBusy(item._id);
    const res = await irisReportingAPI.setApplicability(item._id, mode);
    setApplicabilityBusy("");
    if (!res.success) return toast.error(res.error || tr("Could not update this obligation."));
    toast.success(mode === "exclude"
      ? tr("\"{0}\" is hidden as not applicable.", [item.title])
      : mode === "include"
        ? tr("\"{0}\" is shown again.", [item.title])
        : tr("\"{0}\" follows your location again.", [item.title]));
    loadData(true);
  };

  const closeLocation = useCallback(() => setShowLocation(false), []);

  const handleEdit = (item) => {
    setEditId(item._id);
    setForm({
      title: item.title || "", source: item.source || "",
      legislationRef: item.legislationRef || "", category: item.category || "Reporting",
      obligationType: item.obligationType || "reporting", status: item.status || "planned",
      dueDate: item.dueDate ? new Date(item.dueDate).toISOString().slice(0, 10) : "",
      owner: item.owner || "", ownerEmail: item.ownerEmail || "", reportType: item.reportType || "Statutory report",
      materiality: item.materiality || "Standard", approvalRequired: Boolean(item.approvalRequired),
      evidenceRequired: item.evidenceRequired?.length ? item.evidenceRequired : [""],
      approvalSteps: item.approvalSteps?.length ? item.approvalSteps.map((s) => ({ ...s })) : [],
      details: item.details || "", legislationVersion: item.legislationVersion || "",
      ruleVersion: item.ruleVersion || "1.0", reportingPeriod: item.reportingPeriod || "",
    });
    setShowForm(true);
    setActiveTab("Obligations");
    // Scroll to bottom so the edit form is visible (form is now at the bottom of the list)
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 100);
  };

  const handleDelete = (item) => setDeleteTarget(item);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await irisReportingAPI.deleteRequirement(deleteTarget._id);
    if (res.success) { toast.success(tr("Obligation deleted")); await loadData(true); }
    else toast.error(res.error || tr("Failed to delete"));
    setDeleting(false);
    setDeleteTarget(null);
  };

  const confirmBulkImport = async () => {
    setImporting(true);
    const res = await irisReportingAPI.bulkImportFromLibrary();
    if (res.success) {
      const { imported, skipped } = res.data || {};
      if (imported > 0) {
        toast.success(
          `Imported ${imported} obligation${imported === 1 ? "" : "s"}` +
          (skipped > 0 ? ` — ${skipped} already existed and were skipped` : "")
        );
        await loadData(true);
      } else {
        toast(tr("Nothing new to import — every legislation reference already has an obligation."));
      }
    } else {
      toast.error(res.error || tr("Import failed"));
    }
    setImporting(false);
    setShowImportModal(false);
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(docx|xlsx)$/i.test(file.name)) {
      toast.error(tr("Only .docx and .xlsx templates are supported"));
      return;
    }
    setUploadingTemplate(true);
    const res = await reportTemplateAPI.uploadTemplate(file);
    if (res.success) {
      toast.success(tr("\"{0}\" uploaded", [file.name]));
      await loadData(true);
    } else {
      toast.error(res.error || tr("Failed to upload template"));
    }
    setUploadingTemplate(false);
  };

  const handleDeleteTemplate = (templateId, name) => setDeleteTemplateTarget({ _id: templateId, name });

  const confirmDeleteTemplate = async () => {
    if (!deleteTemplateTarget) return;
    setDeletingTemplate(true);
    const res = await reportTemplateAPI.deleteTemplate(deleteTemplateTarget._id);
    if (res.success) { toast.success(tr("Template deleted")); await loadData(true); }
    else toast.error(res.error || tr("Failed to delete template"));
    setDeletingTemplate(false);
    setDeleteTemplateTarget(null);
  };

  const handleGenerateFromTemplate = async (template) => {
    if (selectedReportIds.size === 0) {
      toast.error(tr("Select at least one obligation first (checkboxes above)"));
      return;
    }
    setGeneratingTemplateId(template._id);
    const res = await reportTemplateAPI.generateFromTemplate(template._id, Array.from(selectedReportIds));
    if (res.success) {
      setPreviewData(res);
    } else {
      toast.error(res.error || tr("Failed to generate report from template"));
    }
    setGeneratingTemplateId(null);
  };

  const handleUpload = async (reqId, file) => {
    setUploadingId(reqId);
    const res = await irisReportingAPI.uploadEvidenceFile(reqId, file);
    if (res.success) { toast.success(tr("File uploaded")); await loadData(true); }
    else toast.error(res.error || tr("Upload failed"));
    setUploadingId(null);
  };

  const handleDeleteFile = async (reqId, fileId) => {
    const res = await irisReportingAPI.deleteEvidenceFile(reqId, fileId);
    if (res.success) { toast.success(tr("File deleted")); await loadData(true); }
    else toast.error(res.error || tr("Delete failed"));
  };

  const handleApproveStep = async (reqId, stepId, decision) => {
    const notes = decision === "rejected"
      ? (window.prompt(tr("Reason for rejection (optional):")) || "")
      : "";
    const res = await irisReportingAPI.decideApprovalStep(reqId, stepId, decision, notes);
    if (res.success) { toast.success(tr("Step {0}", [decision])); await loadData(true); }
    else toast.error(res.error || tr("Action failed"));
  };

  const handleAddComment = async (reqId, text) => {
    const res = await irisReportingAPI.addComment(reqId, text);
    if (res.success) await loadData(true);
    else toast.error(res.error || tr("Comment failed"));
  };

  const handleDeleteComment = async (reqId, commentId) => {
    const res = await irisReportingAPI.deleteComment(reqId, commentId);
    if (res.success) await loadData(true);
    else toast.error(res.error || tr("Failed"));
  };

  // ── Loading & Error states ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-100 border-t-blue-700" />
          <p className="text-sm font-semibold text-slate-500">{tr("Loading IRIS workspace…")}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8">
        <div className="flex items-center gap-2 font-bold text-red-700 mb-2">
          <FiAlertCircle />{" "}{tr("Unable to load IRIS reporting")}</div>
        <p className="text-sm text-red-600 mb-4">{error}</p>
        <button onClick={() => loadData()}
          className="rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800">{tr("Retry")}</button>
      </div>
    );
  }

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* Hero Header */}
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-700 p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-slate-400">{tr("IRIS Reporting and Evidence Map")}</p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-black">{tr("Policy-Driven Statutory Reporting")}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">{tr("Configure obligations, assign evidence requirements, and track reporting progress — from the Financial Management Act 1994 through to AASB/IFRS compliance.")}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-center">
              <p className="text-3xl font-black text-white">{summary?.complianceScore ?? 0}%</p>
              <p className="text-xs font-semibold text-slate-300 mt-0.5">{tr("Compliance Score")}</p>
            </div>
            <button onClick={() => loadData(true)} disabled={refreshing}
              className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/20 transition-colors disabled:opacity-50">
              <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />{tr("Refresh")}</button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label={tr("Total Obligations")} value={summary?.total ?? 0}
          sub={tr("across all categories")} icon={FiDatabase} tone="blue" />
        <StatCard label={tr("Completed")} value={summary?.completed ?? 0}
          sub={tr("{0}% complete", [requirements.length ? Math.round((summary?.completed / summary?.total) * 100) : 0])}
          icon={FiCheckCircle} tone="emerald" />
        <StatCard label={tr("In Progress")} value={summary?.inProgress ?? 0}
          sub={summary?.overdueCount ? tr("{0} overdue", [summary.overdueCount]) : tr("On track")}
          icon={FiClock} tone={summary?.overdueCount > 0 ? "red" : "amber"} />
        <StatCard label={tr("Evidence Files")} value={summary?.evidenceCount ?? 0}
          sub={tr("uploaded across obligations")} icon={FiUploadCloud} tone="blue" />
      </div>

      {/* Where the company operates: decides which obligations are shown */}
      <LocationBar
        location={data?.location}
        hiddenCount={hiddenItems.length}
        showHidden={showHidden}
        onToggleHidden={() => {
          setShowHidden((v) => !v);
          setActiveTab("Obligations");
        }}
        onEdit={() => setShowLocation(true)}
      />

      {/* Tabs */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 flex overflow-x-auto">
          {TABS.map((t) => (
            <Tab key={t} label={tr(t)} active={activeTab === t} onClick={() => setActiveTab(t)}
              count={t === "Approvals" ? pendingApprovals.length : t === "Obligations" ? requirements.length : undefined} />
          ))}
          <div className="ml-auto flex items-center gap-2 px-4">
            {activeTab === "Obligations" && (
              <>
                <button
                  onClick={() => setShowImportModal(true)}
                  className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors">
                  <FiDownload size={13} />{" "}{tr("Import from Library")}</button>
                <button
                  onClick={() => { setEditId(null); setForm(EMPTY_FORM); setPendingFiles([]); setShowForm(true);
                    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 100);
                  }}
                  className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 transition-colors">
                  <FiPlus size={13} />{" "}{tr("New Obligation")}</button>
              </>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6">

          {/* ── Dashboard Tab ─────────────────────────────────────────────── */}
          {activeTab === "Dashboard" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Progress by status */}
                <div className="rounded-2xl border border-slate-200 p-5">
                  <h3 className="text-sm font-black text-slate-900 mb-4">{tr("Obligation Progress")}</h3>
                  <div className="space-y-4">
                    {[
                      { label: tr("Completed"),   count: summary?.completed  || 0, color: "bg-emerald-500" },
                      { label: tr("In Progress"), count: summary?.inProgress || 0, color: "bg-amber-500"   },
                      { label: tr("Blocked"),     count: summary?.blocked    || 0, color: "bg-red-500"     },
                      { label: tr("Planned"),     count: (summary?.total || 0) - (summary?.completed || 0) - (summary?.inProgress || 0) - (summary?.blocked || 0), color: "bg-slate-300" },
                    ].map(({ label, count, color }) => (
                      <div key={label}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-semibold text-slate-600">{label}</span>
                          <span className="font-black text-slate-900">{count} <span className="text-slate-400">({summary?.total ? Math.round((count / summary.total) * 100) : 0}%)</span></span>
                        </div>
                        <ProgressBar value={summary?.total ? (count / summary.total) * 100 : 0} color={color} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Next due / overdue */}
                <div className="rounded-2xl border border-slate-200 p-5">
                  <h3 className="text-sm font-black text-slate-900 mb-4">{tr("Upcoming Deadlines")}</h3>
                  <div className="space-y-3">
                    {requirements
                      .filter((r) => r.dueDate && r.status !== "completed")
                      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
                      .slice(0, 5)
                      .map((r) => {
                        const overdue = new Date(r.dueDate) < new Date();
                        return (
                          <div key={r._id} className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-slate-800 truncate">{r.title}</p>
                              <p className="text-[11px] text-slate-400">{r.owner || tr("Unassigned")}</p>
                            </div>
                            <span className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${overdue ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}`}>
                              {new Date(r.dueDate).toLocaleDateString(dateLocale("en-AU"), { day:"2-digit", month:"short" })}
                            </span>
                          </div>
                        );
                      })
                    }
                    {requirements.filter((r) => r.dueDate && r.status !== "completed").length === 0 && (
                      <p className="text-sm text-slate-400 italic">{tr("No upcoming deadlines.")}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Recent obligations */}
              <div>
                <h3 className="text-sm font-black text-slate-900 mb-3">{tr("Recent Obligations")}</h3>
                <div className="space-y-2">
                  {requirements.slice(0, 3).map((r) => (
                    <div key={r._id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <StatusBadge status={r.status} />
                        <p className="text-sm font-semibold text-slate-800 truncate">{r.title}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <MatBadge value={r.materiality} />
                        <button onClick={() => { setActiveTab("Obligations"); handleEdit(r); }}
                          className="text-xs font-bold text-blue-700 hover:underline">{tr("Edit")}</button>
                      </div>
                    </div>
                  ))}
                  {requirements.length === 0 && (
                    <p className="text-sm text-slate-400 italic text-center py-6">{tr("No obligations yet. Create your first one in the Obligations tab.")}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Obligations Tab ───────────────────────────────────────────── */}
          {activeTab === "Obligations" && (
            <div className="space-y-5">
              {/* Filter bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                  {["all", "planned", "in_progress", "completed", "blocked", "overdue"].map((s) => (
                    <button key={s} onClick={() => { setFilterStatus(s); setPage(1); }}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                        filterStatus === s ? "bg-blue-700 text-white" : "text-slate-500 hover:text-slate-900"
                      }`}>
                      {s === "all" ? tr("All") : s.replace("_", " ")}
                    </button>
                  ))}
                </div>
                <p className="text-xs font-semibold text-slate-500">{tr(filtered.length !== 1 ? "{0} obligations" : "{0} obligation", [filtered.length])}</p>
              </div>

              {/* Search */}
              <div className="relative">
                <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                  placeholder={tr("Search obligations by title, owner, or legislation reference…")}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
                {searchQuery && (
                  <button type="button" onClick={() => { setSearchQuery(""); setPage(1); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <FiX size={14} />
                  </button>
                )}
              </div>

              {showHidden && (
                <HiddenList items={hiddenItems} busyId={applicabilityBusy} onSetApplicability={handleSetApplicability} />
              )}

              {/* Obligation cards */}
              <div className="space-y-4">
                {paginated.map((item) => (
                  <ObligationCard key={item._id} item={item}
                    onEdit={handleEdit} onDelete={handleDelete}
                    onUpload={handleUpload} onDeleteFile={handleDeleteFile}
                    uploading={uploadingId}
                    onApproveStep={handleApproveStep}
                    onAddComment={handleAddComment}
                    onDeleteComment={handleDeleteComment}
                    onSetApplicability={handleSetApplicability} />
                ))}
                {filtered.length === 0 && !showForm && (
                  <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
                    <FiShield size={32} className="mb-3 opacity-30" />
                    <p className="text-sm font-semibold">{tr("No obligations")}{searchQuery ? tr(" matching \"{0}\"", [searchQuery]) : filterStatus !== "all" ? tr(" with status \"{0}\"", [filterStatus.replace("_"," ")]) : ""}
                    </p>
                    {!searchQuery && filterStatus === "all" && hiddenItems.length > 0 && (
                      <p className="mt-1 max-w-sm text-xs">{tr("None of your obligations apply to your location. Add your own, import from the library, or show a hidden one.")}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Pagination */}
              {filtered.length > PAGE_SIZE && (
                <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold text-slate-500">{tr("Page {0} of {1}", [page, totalPages])}</p>
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
                      <FiChevronLeft size={13} />{" "}{tr("Prev")}</button>
                    <button type="button" disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">{tr("Next")}{" "}<FiChevronRight size={13} />
                    </button>
                  </div>
                </div>
              )}

              {/* ── New / Edit obligation form — ALWAYS at the bottom ──────── */}
              {showForm ? (
                <>
                  {/* Business rule warnings */}
                  {ruleWarnings.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 space-y-1">
                      {ruleWarnings.map((w, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm text-amber-800">
                          <FiAlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                          {w}
                        </div>
                      ))}
                    </div>
                  )}
                  <ObligationForm form={form} setForm={setForm} onSubmit={handleSubmit}
                    saving={saving} onCancel={resetForm} editId={editId}
                    pendingFiles={pendingFiles} setPendingFiles={setPendingFiles}
                    legislationLibrary={legLibrary}
                    members={members} />
                </>
              ) : (
                <button
                  onClick={() => { setEditId(null); setForm(EMPTY_FORM); setPendingFiles([]); setShowForm(true); }}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 py-5 text-sm font-bold text-slate-500 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 transition-all">
                  <FiPlus size={16} />{" "}{tr("Add New Obligation")}</button>
              )}
            </div>
          )}

          {/* ── Approvals Tab ─────────────────────────────────────────────── */}
          {activeTab === "Approvals" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-center gap-3">
                <FiAlertTriangle size={16} className="text-amber-600 shrink-0" />
                <p className="text-sm font-semibold text-amber-800">
                  {pendingApprovals.length > 0
                    ? tr(pendingApprovals.length > 1 ? "{0} obligations require approval." : "{0} obligation requires approval.", [pendingApprovals.length])
                    : tr("No pending approvals. All obligations are either approved or do not require approval.")}
                </p>
              </div>
              {pendingApprovals.map((item) => (
                <div key={item._id} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">{item.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{item.source || "—"}{" "}{tr("· Owner:")}{" "}{item.owner || "—"}</p>
                    </div>
                    <ApprovalBadge status={item.approvalStatus || "pending"} />
                  </div>
                  {item.details && <p className="text-sm text-slate-600 mb-3">{item.details}</p>}
                  <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                    <p className="text-xs text-slate-400 flex-1">{tr("Awaiting sign-off before report finalisation.")}</p>
                    <button onClick={() => handleEdit(item)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">{tr("Review & Edit")}</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Report Pack Tab ───────────────────────────────────────────── */}
          {activeTab === "Report Pack" && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
                <div className="flex items-start gap-3">
                  <FiShield size={20} className="text-blue-700 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-black text-blue-900">{tr("Compliance Score:")}{" "}{summary?.complianceScore ?? 0}%</p>
                    <p className="text-xs text-blue-700 mt-1">
                      {(summary?.complianceScore ?? 0) >= 80
                        ? tr("Strong compliance posture. Ensure all evidence is uploaded before sign-off.")
                        : (summary?.complianceScore ?? 0) >= 50
                        ? tr("Moderate compliance. Review in-progress and blocked obligations.")
                        : tr("Compliance needs attention. Prioritise blocked and overdue obligations.")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Search + selection bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:max-w-xs">
                  <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    type="text"
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                    placeholder={tr("Search obligations…")}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-xs font-semibold text-slate-500">
                    {selectedReportIds.size > 0 ? tr("{0} selected", [selectedReportIds.size]) : tr("Select obligations to build a custom report")}
                  </p>

                  {/* Column picker */}
                  <div className="relative" ref={columnMenuRef}>
                    <button
                      type="button"
                      onClick={() => setColumnMenuOpen((open) => !open)}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors">
                      <FiSliders size={13} />{" "}{tr("Columns")}<span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-black text-slate-500">
                        {activeColumns.length}
                      </span>
                      <FiChevronDown size={12} className={`transition-transform ${columnMenuOpen ? "rotate-180" : ""}`} />
                    </button>

                    {columnMenuOpen && (
                      <div className="absolute right-0 top-full z-50 mt-1.5 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2.5">
                          <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">{tr("Show columns")}</p>
                          <button type="button" onClick={resetColumns}
                            className="text-[11px] font-bold text-blue-700 hover:text-blue-900">{tr("Reset")}</button>
                        </div>
                        <div className="max-h-72 overflow-y-auto py-1">
                          {REPORT_COLUMNS.map((col) => {
                            const checked = col.locked || visibleColumnKeys.includes(col.key);
                            return (
                              <label key={col.key}
                                className={`flex items-center gap-2.5 px-3 py-2 text-xs ${
                                  col.locked ? "cursor-default opacity-60" : "cursor-pointer hover:bg-slate-50"
                                }`}>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={col.locked}
                                  onChange={() => toggleColumn(col.key)}
                                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700"
                                />
                                <span className="font-semibold text-slate-700">{col.label}</span>
                                {col.locked && <span className="ml-auto text-[10px] font-bold text-slate-400">{tr("Always")}</span>}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={selectedReportIds.size === 0}
                    onClick={() => setShowCustomReport(true)}
                    className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 transition-colors">
                    <FiFileText size={13} />{" "}{tr("Generate Report")}</button>
                </div>
              </div>

              {/* ── Custom Templates — upload your own .docx/.xlsx, we fill in what we can ── */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-black text-slate-900">{tr("Your Report Templates")}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{tr("Upload your own Word or Excel template — we auto-fill what we track (title, owner, due date, status, legislation reference, evidence) and leave the rest for you to fill in.")}</p>
                  </div>
                  <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors">
                    {uploadingTemplate ? (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
                    ) : (
                      <FiUploadCloud size={13} />
                    )}{tr("Upload Template")}<input type="file" accept=".docx,.xlsx" className="hidden" onChange={handleUploadTemplate} disabled={uploadingTemplate} />
                  </label>
                </div>

                {templates.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {templates.map((t) => (
                      <div key={t._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <FiFileText size={14} className="shrink-0 text-slate-400" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-800">{t.name}</p>
                            <p className="text-[10px] uppercase text-slate-400">{tr("{0} · uploaded by", [t.fileType])}{" "}{t.uploadedBy || "—"}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button type="button" onClick={() => handleGenerateFromTemplate(t)}
                            disabled={generatingTemplateId === t._id || selectedReportIds.size === 0}
                            title={selectedReportIds.size === 0 ? tr("Select obligations below first") : tr("Generate from this template")}
                            className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40 transition-colors">
                            {generatingTemplateId === t._id ? (
                              <span className="h-3 w-3 animate-spin rounded-full border-2 border-blue-300 border-t-blue-700" />
                            ) : (
                              <FiDownload size={11} />
                            )}{tr("Generate")}</button>
                          <button type="button" onClick={() => handleDeleteTemplate(t._id, t.name)}
                            className="rounded-lg border border-red-100 bg-white p-1.5 text-red-400 hover:border-red-300 hover:bg-red-50 hover:text-red-600 transition-colors">
                            <FiTrash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 w-10">
                        <input type="checkbox"
                          checked={reportFiltered.length > 0 && reportFiltered.every((r) => selectedReportIds.has(r._id))}
                          onChange={toggleSelectAllVisible}
                          className="h-4 w-4 rounded border-slate-300 text-blue-700" />
                      </th>
                      {activeColumns.map((col) => (
                        <th key={col.key} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-500 whitespace-nowrap">
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {reportFiltered.length === 0 ? (
                      <tr><td colSpan={activeColumns.length + 1} className="px-4 py-10 text-center text-sm text-slate-400">
                        {reportSearch ? tr("No obligations matching \"{0}\"", [reportSearch]) : tr("No obligations defined yet.")}
                      </td></tr>
                    ) : reportFiltered.map((r) => (
                      <tr key={r._id} className={`transition-colors ${selectedReportIds.has(r._id) ? "bg-blue-50/60" : "hover:bg-slate-50"}`}>
                        <td className="px-4 py-3">
                          <input type="checkbox" checked={selectedReportIds.has(r._id)}
                            onChange={() => toggleReportSelection(r._id)}
                            className="h-4 w-4 rounded border-slate-300 text-blue-700" />
                        </td>
                        {activeColumns.map((col) => (
                          <td key={col.key} className={`px-4 py-3 ${col.cellClass || ""}`}>
                            {col.render(r)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs font-black uppercase tracking-wider text-slate-500 mb-1">{tr("Recommended Next Step")}</p>
                <p className="text-sm text-slate-700">{tr("Maintain a single evidence register per obligation and attach each item to the appropriate report template before final sign-off.")}</p>
              </div>
            </div>
          )}

        </div>
      </div>

      {deleteTarget && (
        <DeleteConfirmModal
          itemLabel="Obligation"
          title={deleteTarget.title}
          loading={deleting}
          onClose={() => !deleting && setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}

      {deleteTemplateTarget && (
        <DeleteConfirmModal
          itemLabel="Template"
          title={deleteTemplateTarget.name}
          loading={deletingTemplate}
          onClose={() => !deletingTemplate && setDeleteTemplateTarget(null)}
          onConfirm={confirmDeleteTemplate}
        />
      )}

      {showLocation && (
        <LocationModal
          onClose={closeLocation}
          onSaved={() => { setShowLocation(false); loadData(true); }}
        />
      )}

      {showImportModal && (
        <ImportLibraryModal
          count={applicableLibrary.length}
          loading={importing}
          onClose={() => !importing && setShowImportModal(false)}
          onConfirm={confirmBulkImport}
        />
      )}

      {showCustomReport && (
        <CustomReportView items={selectedReportItems} onClose={() => setShowCustomReport(false)} />
      )}

      {previewData && (
        <TemplatePreviewModal data={previewData} onClose={() => setPreviewData(null)} />
      )}
    </div>
  );
}

// ─── Custom Report — select-and-export view ────────────────────────────────────
function CustomReportView({ items, onClose }) {
  const workspaceName = useMemo(() => {
    if (typeof window === "undefined") return "Iris Monde Workspace";
    try {
      const stored = JSON.parse(localStorage.getItem("workspace") || "null");
      return stored?.name || stored?.companyName || "Iris Monde Workspace";
    } catch {
      return "Iris Monde Workspace";
    }
  }, []);

  const generatedAt = new Date().toLocaleString(dateLocale("en-AU"), {
    day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  });

  return (
    <div className="fixed inset-0 z-[200] overflow-y-auto bg-white">
      {/* Toolbar — never printed */}
      <div className="iris-no-print sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
        <div>
          <h2 className="text-base font-black text-slate-900">{tr("Custom Report")}</h2>
          <p className="text-xs text-slate-500">{tr(items.length !== 1 ? "{0} obligations" : "{0} obligation", [items.length])}{" "}{tr("selected")}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => window.print()}
            className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 transition-colors">
            <FiDownload size={13} />{" "}{tr("Print / Save as PDF")}</button>
          <button type="button" onClick={onClose}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors">
            <FiX size={13} />{" "}{tr("Close")}</button>
        </div>
      </div>

      {/* Printable report body — only this prints, via the .iris-print-area rule in globals.css */}
      <div className="iris-print-area mx-auto max-w-4xl px-8 py-10">
        <div className="mb-8 border-b border-slate-200 pb-6">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{tr("Compliance Obligation Report")}</p>
          <h1 className="mt-1 text-2xl font-black text-slate-900">{workspaceName}</h1>
          <p className="mt-2 text-xs text-slate-500">{tr(items.length !== 1 ? "Generated {0} · {1} obligations" : "Generated {0} · {1} obligation", [generatedAt, items.length])}
          </p>
        </div>

        <div className="space-y-6">
          {items.map((r, idx) => (
            <div key={r._id} className="break-inside-avoid rounded-xl border border-slate-200 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {idx + 1}. {r.category || tr("Obligation")}
                  </p>
                  <h3 className="text-base font-black text-slate-900">{r.title}</h3>
                  {r.legislationRef && (
                    <p className="mt-0.5 text-xs font-mono text-slate-500">{r.legislationRef} — {r.source || "—"}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <StatusBadge status={r.status} />
                  <MatBadge value={r.materiality} />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">{tr("Owner")}</p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-700">{r.owner || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">{tr("Due Date")}</p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-700">
                    {r.dueDate ? new Date(r.dueDate).toLocaleDateString(dateLocale("en-AU"), { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">{tr("Reporting Period")}</p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-700">{r.reportingPeriod || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">{tr("Approval")}</p>
                  <p className="mt-0.5 text-xs font-semibold capitalize text-slate-700">
                    {r.approvalRequired ? (r.approvalStatus || "pending").replace("_", " ") : tr("Not required")}
                  </p>
                </div>
              </div>

              {r.details && (
                <div className="mt-4">
                  <p className="text-[10px] font-bold uppercase text-slate-400">{tr("Details")}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{r.details}</p>
                </div>
              )}

              {r.evidenceRequired?.length > 0 && (
                <div className="mt-4">
                  <p className="text-[10px] font-bold uppercase text-slate-400">{tr("Evidence Required")}</p>
                  <ul className="mt-1 list-inside list-disc text-xs text-slate-600">
                    {r.evidenceRequired.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </div>
              )}

              <div className="mt-4">
                <p className="text-[10px] font-bold uppercase text-slate-400">{tr("Evidence Files (")}{r.evidenceFiles?.length || 0})
                </p>
                {r.evidenceFiles?.length > 0 ? (
                  <ul className="mt-1 text-xs text-slate-600">
                    {r.evidenceFiles.map((f) => <li key={f._id}>{f.fileName}</li>)}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs italic text-slate-400">{tr("No files attached")}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-slate-200 pt-4 text-center text-[10px] text-slate-400">{tr("Generated from {0} — for internal board and third-party review purposes.", [workspaceName])}</div>
      </div>
    </div>
  );
}

// ─── Template Preview — editable table for xlsx, read-only preview for docx ───
function TemplatePreviewModal({ data, onClose }) {
  const isXlsx = data.fileType === "xlsx";
  const [sheets, setSheets] = useState(() =>
    isXlsx ? data.sheets.map((s) => ({ ...s, rows: s.rows.map((r) => [...r]) })) : []
  );
  const [activeSheet, setActiveSheet] = useState(0);
  const [downloading, setDownloading] = useState(false);

  const updateCell = (sheetIdx, rowIdx, colIdx, value) => {
    setSheets((prev) => {
      const next = [...prev];
      const rows = next[sheetIdx].rows.map((r) => [...r]);
      while (rows[rowIdx].length <= colIdx) rows[rowIdx].push("");
      rows[rowIdx][colIdx] = value;
      next[sheetIdx] = { ...next[sheetIdx], rows };
      return next;
    });
  };

  const downloadBlob = (blob, fileName) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadXlsx = async () => {
    setDownloading(true);
    const res = await reportTemplateAPI.finalizeXlsx(data.fileName, sheets);
    if (res.success) { downloadBlob(res.blob, data.fileName); toast.success(tr("Downloaded")); }
    else toast.error(res.error || tr("Failed to download"));
    setDownloading(false);
  };

  const handleDownloadDocx = () => {
    const byteChars = atob(data.fileBase64);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
    downloadBlob(new Blob([new Uint8Array(byteNumbers)], { type: data.mimeType }), data.fileName);
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-slate-950/50 p-4">
      <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-sm font-black text-slate-900">{data.fileName}</p>
            <p className="text-xs text-slate-500">
              {isXlsx ? tr("Review and edit any cell below before downloading") : tr("Preview only — edit in Word after downloading")}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <FiX size={18} />
          </button>
        </div>

        {isXlsx && sheets.length > 1 && (
          <div className="flex gap-1 border-b border-slate-200 bg-slate-50 px-3 pt-2">
            {sheets.map((s, i) => (
              <button key={i} type="button" onClick={() => setActiveSheet(i)}
                className={`rounded-t-lg border border-b-0 px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeSheet === i ? "border-slate-200 bg-white text-blue-700" : "border-transparent text-slate-500 hover:text-slate-700"
                }`}>
                {s.name}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-auto p-5">
          {isXlsx ? (
            <table className="border-collapse text-xs">
              <tbody>
                {sheets[activeSheet]?.rows.map((row, rowIdx) => (
                  <tr key={rowIdx}>
                    {row.map((cell, colIdx) => (
                      <td key={colIdx} className="border border-slate-200 p-0">
                        <input
                          value={cell}
                          onChange={(e) => updateCell(activeSheet, rowIdx, colIdx, e.target.value)}
                          className="w-32 border-0 px-2 py-1.5 text-xs outline-none focus:bg-blue-50"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div
              className="text-sm text-slate-700 [&_h1]:mb-3 [&_h1]:text-xl [&_h1]:font-black [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_li]:mb-1 [&_p]:mb-3 [&_strong]:font-bold [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-slate-200 [&_td]:p-2 [&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:p-2 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5"
              dangerouslySetInnerHTML={{ __html: data.previewHtml }}
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-5 py-4">
          <button type="button" onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">{tr("Cancel")}</button>
          <button type="button" onClick={isXlsx ? handleDownloadXlsx : handleDownloadDocx} disabled={downloading}
            className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors">
            <FiDownload size={14} /> {downloading ? tr("Preparing…") : tr("Download")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Import-from-Library Confirmation Modal ────────────────────────────────────
function ImportLibraryModal({ count, loading, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={tr("Close import dialog")}
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-xl bg-white p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
          <FiDownload className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-black text-slate-950">{tr("Import from Legislation Library?")}</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm font-medium text-slate-600">{tr("This creates an obligation for every one of the")}{" "}<span className="font-bold text-slate-950">{count}</span>{" "}{tr("legislation references in your library (FMA, Standing Directions, AASB, and others) that isn't already tracked here. Entries already present are skipped — safe to run more than once.")}{" "}{tr("Only references that apply to your location are included.")}</p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >{tr("Cancel")}</button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <FiDownload className="h-4 w-4" />
            )}{tr("Import All")}</button>
        </div>
      </div>
    </div>
  );
}

// ─── Delete Confirmation Modal ─────────────────────────────────────────────────
function DeleteConfirmModal({ itemLabel = "Item", title, loading, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={tr("Close delete dialog")}
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-xl bg-white p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-red-50 text-red-600">
          <FiAlertCircle className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-black text-slate-950">{tr("Delete")}{" "}{itemLabel}?</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm font-medium text-slate-600">{tr("Are you sure you want to delete")}{" "}
          <span className="font-bold text-slate-950">{title || tr("this {0}", [itemLabel.toLowerCase()])}</span>{tr("? This action cannot be undone.")}</p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >{tr("Cancel")}</button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <FiTrash2 className="h-4 w-4" />
            )}{tr("Delete")}</button>
        </div>
      </div>
    </div>
  );
}
