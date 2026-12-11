"use client";

import { useEffect, useState } from "react";
import { FiCheck, FiChevronDown, FiChevronUp, FiInbox, FiPieChart, FiPlus, FiSearch, FiSend } from "react-icons/fi";
import { toast } from "../../../components/Toast";
import { budgetAPI } from "../../api/budgetAPI";
import {
  DONOR_TYPES, SECTORS, REPLY_LABELS, inputCls, money, range, fmtDate, typeLabel,
  Field, Tags, Pill, KycBadge, KycPanel, DocumentList, FilePicker,
} from "../../../components/budget/shared";

/**
 * Budget management, company side.
 * The company's responsible admin picks potential donors (shown as short
 * anonymous profiles) and sends a funding request. The Iris Monde admin checks
 * it before any donor sees it, and passes donor replies on.
 */

const EMPTY = { title: "", description: "", sector: "", region: "", amount: "", currency: "AUD", deadline: "", donorTypes: [] };

const statusTone = (r) => (r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "amber");

function NewRequest({ verified, onSent }) {
  const [form, setForm] = useState(EMPTY);
  const [donors, setDonors] = useState(null);
  const [selected, setSelected] = useState([]);
  const [files, setFiles] = useState([]);
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const toggleType = (t) => setForm({ ...form, donorTypes: form.donorTypes.includes(t) ? form.donorTypes.filter((x) => x !== t) : [...form.donorTypes, t] });
  const toggleDonor = (id) => setSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  const search = async () => {
    if (!form.title.trim()) return toast.error("Say what you are raising money for");
    setSearching(true);
    const res = await budgetAPI.companyMatches(form);
    setSearching(false);
    if (!res.success) return toast.error(res.error || "Could not load potential donors");
    setDonors(res.donors || []);
    setSelected([]);
  };

  const send = async () => {
    if (!selected.length) return toast.error("Select at least one potential donor");
    const { donorTypes, ...fields } = form;
    setSending(true);
    const res = await budgetAPI.createRequest({ ...fields, donorIds: selected }, files);
    setSending(false);
    if (!res.success) return toast.error(res.error || "Could not send the request");
    toast.success(res.request?.status === "approved"
      ? "Request approved and sent to the donors"
      : "Request sent to the Iris Monde admin for review");
    setForm(EMPTY); setDonors(null); setSelected([]); setFiles([]);
    onSent();
  };

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">1. What do you need funding for?</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title">
            <input value={form.title} onChange={set("title")} placeholder="e.g. Women's micro-business training, Dakar" className={inputCls} />
          </Field>
          <Field label="Sector">
            <input value={form.sector} onChange={set("sector")} list="budget-sectors" placeholder="e.g. Small business" className={inputCls} />
            <datalist id="budget-sectors">{SECTORS.map((s) => <option key={s} value={s} />)}</datalist>
          </Field>
          <Field label="Region or country">
            <input value={form.region} onChange={set("region")} placeholder="e.g. Senegal" className={inputCls} />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <Field label="Amount needed">
                <input value={form.amount} onChange={set("amount")} inputMode="decimal" placeholder="25000" className={inputCls} />
              </Field>
            </div>
            <Field label="Currency">
              <input value={form.currency} onChange={set("currency")} maxLength={3} className={`${inputCls} uppercase`} />
            </Field>
          </div>
          <Field label="Deadline (optional)">
            <input type="date" value={form.deadline} onChange={set("deadline")} className={inputCls} />
          </Field>
        </div>
        <Field label="Description">
          <textarea value={form.description} onChange={set("description")} rows={3} placeholder="Who benefits, what the money pays for, how long it runs..." className={inputCls} />
        </Field>
        <Field label="Kinds of donor (optional)" hint="Leave all off to see every kind.">
          <div className="flex flex-wrap gap-1.5">
            {DONOR_TYPES.map((t) => (
              <button key={t.value} type="button" onClick={() => toggleType(t.value)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${form.donorTypes.includes(t.value) ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"}`}>
                {t.label}
              </button>
            ))}
          </div>
        </Field>
        <button type="button" onClick={search} disabled={searching}
          className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50">
          <FiSearch size={14} /> {searching ? "Searching…" : "Find potential donors"}
        </button>
      </div>

      {donors && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-black uppercase tracking-wider text-slate-400">2. Select potential donors</p>
          <p className="text-xs text-slate-500">
            Donors are shown by reference only. The Iris Monde admin checks your request before it reaches them, and passes their replies to you.
          </p>
          {!donors.length && (
            <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">
              No verified donor matches this yet. Try a wider region, or leave the donor kinds off.
            </p>
          )}
          {donors.map((d) => {
            const on = selected.includes(d.id);
            return (
              <button key={d.id} type="button" onClick={() => toggleDonor(d.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${on ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white hover:border-blue-300"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`flex h-4 w-4 items-center justify-center rounded border ${on ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 bg-white"}`}>
                        {on && <FiCheck size={11} />}
                      </span>
                      <span className="text-sm font-black text-slate-900">{d.ref}</span>
                      <Pill tone="blue">{typeLabel(d.type)}</Pill>
                      <Pill tone={d.score >= 80 ? "green" : d.score >= 50 ? "amber" : "slate"}>{d.fit}</Pill>
                    </div>
                    <p className="text-xs text-slate-500">{[range(d), d.regions?.join(", ")].filter(Boolean).join(" · ")}</p>
                    {d.about && <p className="text-xs text-slate-600">{d.about}</p>}
                    <Tags items={d.sectors} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {donors?.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-black uppercase tracking-wider text-slate-400">3. Supporting documents (optional)</p>
          <FilePicker files={files} onChange={setFiles} label="Attach business plan, budget, reports..." />
          {!verified && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              You can send this now. The admin can approve it once your company verification is approved.
            </p>
          )}
          <button type="button" onClick={send} disabled={sending || !selected.length}
            className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
            <FiSend size={14} /> {sending ? "Sending…" : `Send request (${selected.length} donor${selected.length === 1 ? "" : "s"})`}
          </button>
        </div>
      )}
    </div>
  );
}

function RequestCard({ r }) {
  const [open, setOpen] = useState(false);
  const replies = r.donors.flatMap((d) => d.replies.map((x) => ({ ...x, ref: d.ref, type: x.type, donorType: d.type })));
  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-start justify-between gap-4 p-4">
        <div className="min-w-0 flex-1 cursor-pointer space-y-1" onClick={() => setOpen(!open)}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-black text-slate-900">{r.title}</p>
            <Pill tone={statusTone(r)}>{r.statusLabel}</Pill>
            {replies.length > 0 && <Pill tone="blue">{replies.length} repl{replies.length === 1 ? "y" : "ies"}</Pill>}
          </div>
          <p className="text-xs text-slate-500">
            {[money(r.amount, r.currency), r.sector, r.region, r.deadline && `by ${fmtDate(r.deadline)}`, `${r.donors.length} donor(s)`].filter(Boolean).join(" · ")}
          </p>
        </div>
        <button type="button" onClick={() => setOpen(!open)}
          className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50">
          {open ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />} Details
        </button>
      </div>
      {open && (
        <div className="space-y-4 border-t border-slate-100 p-4">
          {r.decisionNote && (
            <div className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900"><b>Message from the admin:</b> {r.decisionNote}</div>
          )}
          <div>
            <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">Donor replies</p>
            {replies.length ? replies.map((x, i) => (
              <div key={i} className="mb-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <b>{x.ref}</b> <span className="text-slate-500">{typeLabel(x.donorType)}</span>
                  <Pill tone={x.type === "interested" ? "green" : x.type === "declined" ? "red" : "amber"}>{REPLY_LABELS[x.type]}</Pill>
                  <span className="text-slate-400">{fmtDate(x.at)}</span>
                </div>
                {x.message && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{x.message}</p>}
              </div>
            )) : <p className="text-xs text-slate-400">No replies yet.</p>}
          </div>
          <div>
            <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">Selected donors</p>
            <div className="flex flex-wrap gap-1.5">
              {r.donors.map((d) => (
                <span key={d.ref} className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">
                  {d.ref} · {typeLabel(d.type)} {d.sent ? "· sent" : ""}
                </span>
              ))}
            </div>
          </div>
          {r.description && <p className="whitespace-pre-wrap text-sm text-slate-600">{r.description}</p>}
          <div>
            <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">Documents</p>
            <DocumentList documents={r.documents} fetchLinks={(docId) => budgetAPI.companyRequestDocument(r.id, docId)} />
          </div>
          <div>
            <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">History</p>
            <ol className="space-y-1">
              {r.events.map((e, i) => (
                <li key={i} className="text-xs text-slate-600"><span className="text-slate-400">{fmtDate(e.at)}</span> · {e.text}</li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BudgetManagementPage() {
  const [tab, setTab] = useState("requests");
  const [kyc, setKyc] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = () => Promise.all([budgetAPI.companyVerification(), budgetAPI.companyRequests()]);
  const apply = ([k, r]) => {
    if (k.success) setKyc(k.kyc); else toast.error(k.error || "Could not load your verification");
    if (r.success) setRequests(r.requests || []); else toast.error(r.error || "Could not load your requests");
    setLoading(false);
  };
  const load = () => fetchAll().then(apply);

  useEffect(() => {
    let cancelled = false;
    fetchAll().then((res) => { if (!cancelled) apply(res); });
    return () => { cancelled = true; };
  }, []);

  const submitKyc = async (files) => {
    const res = await budgetAPI.companyKyc(files);
    if (!res.success) { toast.error(res.error || "Upload failed"); return false; }
    toast.success("Documents sent to the admin for verification");
    setKyc(res.kyc);
    return true;
  };

  const verified = kyc?.status === "approved";
  const waiting = requests.filter((r) => r.status === "submitted").length;
  const sent = requests.filter((r) => r.status === "approved").length;
  const replies = requests.reduce((n, r) => n + r.donors.reduce((m, d) => m + d.replies.length, 0), 0);
  const tabCls = (t) => `flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold ${tab === t ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900">Budget management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Find potential donors and investors for your projects and send them funding requests. The Iris Monde admin checks every request and passes on the replies.
          </p>
        </div>
        {kyc && <KycBadge status={kyc.status} />}
      </div>

      {!loading && !verified && (
        <KycPanel kyc={kyc} who="Your company" onSubmit={submitKyc} fetchLinks={(id) => budgetAPI.companyKycDocument(id)} />
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {[["Waiting for review", waiting], ["Sent to donors", sent], ["Donor replies", replies]].map(([label, n]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-bold uppercase text-slate-400">{label}</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{n}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 sm:w-fit">
        <button type="button" className={tabCls("requests")} onClick={() => setTab("requests")}><FiInbox size={14} /> My requests</button>
        <button type="button" className={tabCls("new")} onClick={() => setTab("new")}><FiPlus size={14} /> New request</button>
      </div>

      {tab === "new" && <NewRequest verified={verified} onSent={() => { setTab("requests"); load(); }} />}

      {tab === "requests" && (
        <div className="space-y-3">
          {!loading && !requests.length && (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center">
              <FiPieChart size={28} className="mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-slate-400">No funding requests yet.</p>
              <button type="button" onClick={() => setTab("new")} className="mt-3 text-sm font-bold text-blue-700 hover:underline">Start a new request</button>
            </div>
          )}
          {requests.map((r) => <RequestCard key={r.id} r={r} />)}
        </div>
      )}
    </div>
  );
}
