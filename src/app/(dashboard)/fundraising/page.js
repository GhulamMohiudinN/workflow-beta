"use client";

import { useEffect, useState } from "react";
import {
  FiEdit2, FiHeart, FiPlus, FiSearch, FiTarget, FiTrash2, FiUsers, FiX, FiCheck, FiMinus,
} from "react-icons/fi";
import { toast } from "../../../components/Toast";
import { fundraisingAPI } from "../../api/fundraisingAPI";

/**
 * Fundraising
 * -----------
 * Donors: the banks, microfinance institutions, private funders, NGOs and so
 * on the organisation can approach, with what each one funds.
 * Funding needs: what the organisation is raising money for.
 * Each need lists the donors that fit it, best first, with the reasons.
 */

const DONOR_TYPES = [
  { value: "bank", label: "Bank" },
  { value: "microfinance", label: "Microfinance" },
  { value: "private", label: "Private funder" },
  { value: "ngo", label: "NGO" },
  { value: "foundation", label: "Foundation" },
  { value: "government", label: "Government" },
  { value: "other", label: "Other" },
];
const typeLabel = (v) => DONOR_TYPES.find((t) => t.value === v)?.label || v;

const DONOR_STATUS = [
  { value: "prospect", label: "Prospect", cls: "bg-amber-100 text-amber-800" },
  { value: "active", label: "Active", cls: "bg-green-100 text-green-800" },
  { value: "inactive", label: "Inactive", cls: "bg-slate-100 text-slate-600" },
];
const NEED_STATUS = [
  { value: "open", label: "Open", cls: "bg-blue-100 text-blue-800" },
  { value: "funded", label: "Funded", cls: "bg-green-100 text-green-800" },
  { value: "closed", label: "Closed", cls: "bg-slate-100 text-slate-600" },
];

// Suggestions only; any sector can be typed.
const SECTORS = [
  "Education", "Health", "Agriculture", "Small business", "Women's empowerment",
  "Youth", "Technology", "Environment", "Housing", "Community", "Humanitarian",
];

const EMPTY_DONOR = {
  name: "", type: "bank", status: "prospect", contactName: "", contactEmail: "", contactPhone: "",
  website: "", sectors: "", regions: "", minAmount: "", maxAmount: "", currency: "AUD", criteria: "", notes: "",
};
const EMPTY_NEED = {
  title: "", description: "", sector: "", region: "", amount: "", currency: "AUD", deadline: "", donorTypes: [], status: "open",
};

const inputCls = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none";

const money = (n, currency) =>
  n === null || n === undefined || n === "" ? "" : `${currency || ""} ${Number(n).toLocaleString()}`.trim();

const range = (d) => {
  const min = money(d.minAmount, d.currency);
  const max = money(d.maxAmount, d.currency);
  if (min && max) return `${min} – ${max}`;
  if (min) return `From ${min}`;
  if (max) return `Up to ${max}`;
  return "Any amount";
};

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

function Pill({ options, value }) {
  const o = options.find((x) => x.value === value) || options[0];
  return <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${o.cls}`}>{o.label}</span>;
}

function Tags({ items }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((s) => (
        <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{s}</span>
      ))}
    </div>
  );
}

// ─── Donor form ───────────────────────────────────────────────────────────────
function DonorForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const editing = Boolean(initial._id);

  const toggleSector = (s) => {
    const list = form.sectors.split(",").map((x) => x.trim()).filter(Boolean);
    const next = list.some((x) => x.toLowerCase() === s.toLowerCase())
      ? list.filter((x) => x.toLowerCase() !== s.toLowerCase())
      : [...list, s];
    setForm({ ...form, sectors: next.join(", ") });
  };
  const hasSector = (s) => form.sectors.toLowerCase().split(",").map((x) => x.trim()).includes(s.toLowerCase());

  const save = async () => {
    if (!form.name.trim()) return toast.error("Donor name is required");
    const { _id, ...payload } = form;
    setSaving(true);
    const res = editing ? await fundraisingAPI.updateDonor(_id, payload) : await fundraisingAPI.createDonor(payload);
    setSaving(false);
    if (!res.success) return toast.error(res.error || "Could not save the donor");
    toast.success(editing ? "Donor updated" : "Donor added");
    onSaved();
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">{editing ? "Edit donor" : "Add a donor"}</p>
        <button type="button" onClick={onCancel} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Close"><FiX /></button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Name">
          <input value={form.name} onChange={set("name")} placeholder="e.g. Ecobank Foundation" className={inputCls} />
        </Field>
        <Field label="Type">
          <select value={form.type} onChange={set("type")} className={inputCls}>
            {DONOR_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select value={form.status} onChange={set("status")} className={inputCls}>
            {DONOR_STATUS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contact person">
          <input value={form.contactName} onChange={set("contactName")} placeholder="Full name" className={inputCls} />
        </Field>
        <Field label="Contact email">
          <input value={form.contactEmail} onChange={set("contactEmail")} type="email" placeholder="name@example.com" className={inputCls} />
        </Field>
        <Field label="Contact phone">
          <input value={form.contactPhone} onChange={set("contactPhone")} placeholder="+61 ..." className={inputCls} />
        </Field>
        <Field label="Website">
          <input value={form.website} onChange={set("website")} placeholder="https://" className={inputCls} />
        </Field>
      </div>

      <p className="pt-2 text-xs font-black uppercase tracking-wider text-slate-400">Matching criteria</p>
      <Field label="Sectors they fund" hint="Tap a suggestion or type your own, separated by commas. Leave empty if they fund any sector.">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {SECTORS.map((s) => (
            <button key={s} type="button" onClick={() => toggleSector(s)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${hasSector(s) ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"}`}>
              {s}
            </button>
          ))}
        </div>
        <input value={form.sectors} onChange={set("sectors")} placeholder="Education, Health" className={inputCls} />
      </Field>
      <Field label="Regions or countries they fund" hint='Separated by commas, e.g. "Senegal, West Africa". Write "Global" if they fund anywhere.'>
        <input value={form.regions} onChange={set("regions")} placeholder="Australia, Senegal" className={inputCls} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Minimum amount">
          <input value={form.minAmount} onChange={set("minAmount")} inputMode="decimal" placeholder="Optional" className={inputCls} />
        </Field>
        <Field label="Maximum amount">
          <input value={form.maxAmount} onChange={set("maxAmount")} inputMode="decimal" placeholder="Optional" className={inputCls} />
        </Field>
        <Field label="Currency">
          <input value={form.currency} onChange={set("currency")} maxLength={3} placeholder="AUD" className={`${inputCls} uppercase`} />
        </Field>
      </div>
      <Field label="Eligibility rules (in their words)">
        <textarea value={form.criteria} onChange={set("criteria")} rows={3}
          placeholder="e.g. Registered non-profits only, projects must run at least 12 months..." className={inputCls} />
      </Field>
      <Field label="Notes">
        <textarea value={form.notes} onChange={set("notes")} rows={2} placeholder="Meetings, history, next step..." className={inputCls} />
      </Field>

      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
          <FiCheck size={14} /> {saving ? "Saving…" : editing ? "Save changes" : "Add donor"}
        </button>
        <button type="button" onClick={onCancel}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─── Funding need form ───────────────────────────────────────────────────────
function NeedForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const editing = Boolean(initial._id);

  const toggleType = (t) =>
    setForm({ ...form, donorTypes: form.donorTypes.includes(t) ? form.donorTypes.filter((x) => x !== t) : [...form.donorTypes, t] });

  const save = async () => {
    if (!form.title.trim()) return toast.error("Title is required");
    const { _id, ...payload } = form;
    setSaving(true);
    const res = editing ? await fundraisingAPI.updateNeed(_id, payload) : await fundraisingAPI.createNeed(payload);
    setSaving(false);
    if (!res.success) return toast.error(res.error || "Could not save the funding need");
    toast.success(editing ? "Funding need updated" : "Funding need added");
    onSaved();
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">{editing ? "Edit funding need" : "Add a funding need"}</p>
        <button type="button" onClick={onCancel} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Close"><FiX /></button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="What are you raising money for?">
          <input value={form.title} onChange={set("title")} placeholder="e.g. Women's micro-business training, Dakar" className={inputCls} />
        </Field>
        <Field label="Status">
          <select value={form.status} onChange={set("status")} className={inputCls}>
            {NEED_STATUS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Sector">
          <input value={form.sector} onChange={set("sector")} list="fundraising-sectors" placeholder="e.g. Education" className={inputCls} />
          <datalist id="fundraising-sectors">{SECTORS.map((s) => <option key={s} value={s} />)}</datalist>
        </Field>
        <Field label="Region or country">
          <input value={form.region} onChange={set("region")} placeholder="e.g. Senegal" className={inputCls} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Amount needed">
          <input value={form.amount} onChange={set("amount")} inputMode="decimal" placeholder="e.g. 25000" className={inputCls} />
        </Field>
        <Field label="Currency">
          <input value={form.currency} onChange={set("currency")} maxLength={3} className={`${inputCls} uppercase`} />
        </Field>
        <Field label="Deadline">
          <input value={form.deadline} onChange={set("deadline")} type="date" className={inputCls} />
        </Field>
      </div>
      <Field label="Which kinds of donor?" hint="Leave all off to consider every kind.">
        <div className="flex flex-wrap gap-1.5">
          {DONOR_TYPES.map((t) => (
            <button key={t.value} type="button" onClick={() => toggleType(t.value)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${form.donorTypes.includes(t.value) ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Description">
        <textarea value={form.description} onChange={set("description")} rows={3} placeholder="Who benefits, what the money pays for..." className={inputCls} />
      </Field>
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
          <FiCheck size={14} /> {saving ? "Saving…" : editing ? "Save changes" : "Add funding need"}
        </button>
        <button type="button" onClick={onCancel}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─── Matches for one need ────────────────────────────────────────────────────
function Matches({ needId }) {
  const [matches, setMatches] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fundraisingAPI.matches(needId).then((res) => {
      if (cancelled) return;
      if (res.success) setMatches(res.matches || []);
      else { toast.error(res.error || "Could not find matches"); setMatches([]); }
    });
    return () => { cancelled = true; };
  }, [needId]);

  if (!matches) return <p className="text-xs text-slate-400">Finding donors…</p>;
  if (!matches.length) {
    return (
      <p className="text-sm text-slate-500">
        No donor fits yet. Add donors on the Donors tab, with the sectors, regions and amounts they fund.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {matches.map(({ donor, score, reasons }) => (
        <div key={donor._id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{donor.name}</p>
              <p className="text-[11px] text-slate-500">
                {typeLabel(donor.type)} · {range(donor)}
                {donor.contactEmail && <> · <a className="text-blue-700 hover:underline" href={`mailto:${donor.contactEmail}`}>{donor.contactEmail}</a></>}
              </p>
            </div>
            <div className="w-28 shrink-0 text-right">
              <p className={`text-sm font-black ${score >= 80 ? "text-green-700" : score >= 50 ? "text-amber-700" : "text-slate-500"}`}>{score}% fit</p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className={`h-full rounded-full ${score >= 80 ? "bg-green-600" : score >= 50 ? "bg-amber-500" : "bg-slate-400"}`} style={{ width: `${score}%` }} />
              </div>
            </div>
          </div>
          <ul className="mt-2 grid gap-1 sm:grid-cols-3">
            {reasons.map((r) => (
              <li key={r.text} className={`flex items-start gap-1 text-[11px] ${r.ok ? "text-slate-600" : "text-red-600"}`}>
                {r.ok ? <FiCheck size={11} className="mt-0.5 shrink-0 text-green-600" /> : <FiMinus size={11} className="mt-0.5 shrink-0" />}
                {r.text}
              </li>
            ))}
          </ul>
          {donor.criteria && <p className="mt-2 whitespace-pre-wrap text-[11px] text-slate-500"><b>Their rules:</b> {donor.criteria}</p>}
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function FundraisingPage() {
  const [tab, setTab] = useState("needs");
  const [donors, setDonors] = useState([]);
  const [needs, setNeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [donorForm, setDonorForm] = useState(null); // null = closed
  const [needForm, setNeedForm] = useState(null);
  const [openNeed, setOpenNeed] = useState(null);
  const [query, setQuery] = useState("");

  const fetchAll = () => Promise.all([fundraisingAPI.listDonors(), fundraisingAPI.listNeeds()]);
  const apply = ([d, n]) => {
    if (d.success) setDonors(d.donors || []); else toast.error(d.error || "Could not load donors");
    if (n.success) setNeeds(n.needs || []); else toast.error(n.error || "Could not load funding needs");
    setLoading(false);
  };
  const load = () => fetchAll().then(apply);

  useEffect(() => {
    let cancelled = false;
    fetchAll().then((results) => { if (!cancelled) apply(results); });
    return () => { cancelled = true; };
  }, []);

  const editDonor = (d) => setDonorForm({
    ...EMPTY_DONOR, ...d,
    sectors: (d.sectors || []).join(", "),
    regions: (d.regions || []).join(", "),
    minAmount: d.minAmount ?? "", maxAmount: d.maxAmount ?? "",
  });
  const editNeed = (n) => setNeedForm({
    ...EMPTY_NEED, ...n,
    amount: n.amount ?? "",
    deadline: n.deadline ? String(n.deadline).slice(0, 10) : "",
    donorTypes: n.donorTypes || [],
  });

  const removeDonor = async (d) => {
    if (!window.confirm(`Delete ${d.name}? This cannot be undone.`)) return;
    const res = await fundraisingAPI.removeDonor(d._id);
    if (res.success) { toast.success("Donor deleted"); load(); } else toast.error(res.error || "Could not delete");
  };
  const removeNeed = async (n) => {
    if (!window.confirm(`Delete "${n.title}"? This cannot be undone.`)) return;
    const res = await fundraisingAPI.removeNeed(n._id);
    if (res.success) { toast.success("Funding need deleted"); load(); } else toast.error(res.error || "Could not delete");
  };

  const q = query.trim().toLowerCase();
  const shownDonors = q
    ? donors.filter((d) => [d.name, d.type, d.contactName, ...(d.sectors || []), ...(d.regions || [])].join(" ").toLowerCase().includes(q))
    : donors;
  const openNeeds = needs.filter((n) => n.status === "open");
  const activeDonors = donors.filter((d) => d.status === "active");
  const stillToRaise = openNeeds.filter((n) => n.amount).reduce((acc, n) => {
    acc[n.currency] = (acc[n.currency] || 0) + n.amount;
    return acc;
  }, {});

  const tabCls = (t) =>
    `flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold ${tab === t ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <div>
        <h1 className="text-xl font-black text-slate-900">Fundraising</h1>
        <p className="mt-1 text-sm text-slate-500">
          Keep your donors (banks, microfinance, private funders, NGOs) in one place with what each one funds, then see which donors fit each funding need.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Donors</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{donors.length}</p>
          <p className="text-[11px] text-slate-500">{activeDonors.length} active</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Open funding needs</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{openNeeds.length}</p>
          <p className="text-[11px] text-slate-500">{needs.length - openNeeds.length} funded or closed</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Still to raise</p>
          <p className="mt-1 text-lg font-black text-slate-900">
            {Object.keys(stillToRaise).length ? Object.entries(stillToRaise).map(([c, v]) => money(v, c)).join(" · ") : "—"}
          </p>
          <p className="text-[11px] text-slate-500">across open needs</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
          <button type="button" className={tabCls("needs")} onClick={() => setTab("needs")}><FiTarget size={14} /> Funding needs</button>
          <button type="button" className={tabCls("donors")} onClick={() => setTab("donors")}><FiUsers size={14} /> Donors</button>
        </div>
        {tab === "donors" ? (
          <button type="button" onClick={() => setDonorForm({ ...EMPTY_DONOR })}
            className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800">
            <FiPlus size={14} /> Add donor
          </button>
        ) : (
          <button type="button" onClick={() => setNeedForm({ ...EMPTY_NEED })}
            className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800">
            <FiPlus size={14} /> Add funding need
          </button>
        )}
      </div>

      {tab === "donors" && (
        <div className="space-y-3">
          {donorForm && (
            <DonorForm key={donorForm._id || "new"} initial={donorForm}
              onCancel={() => setDonorForm(null)} onSaved={() => { setDonorForm(null); load(); }} />
          )}

          <div className="relative">
            <FiSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search donors by name, type, sector or region"
              className={`${inputCls} pl-9`} />
          </div>

          {!loading && shownDonors.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center">
              <FiHeart size={28} className="mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-slate-400">{donors.length ? "No donor matches your search" : "No donors yet. Add your first one."}</p>
            </div>
          )}

          {shownDonors.map((d) => (
            <div key={d._id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-black text-slate-900">{d.name}</p>
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">{typeLabel(d.type)}</span>
                    <Pill options={DONOR_STATUS} value={d.status} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {range(d)}
                    {d.regions?.length ? ` · ${d.regions.join(", ")}` : ""}
                    {d.contactName ? ` · ${d.contactName}` : ""}
                    {d.contactEmail && <> · <a className="text-blue-700 hover:underline" href={`mailto:${d.contactEmail}`}>{d.contactEmail}</a></>}
                    {d.contactPhone ? ` · ${d.contactPhone}` : ""}
                  </p>
                  <Tags items={d.sectors} />
                  {d.notes && <p className="whitespace-pre-wrap text-[11px] text-slate-500">{d.notes}</p>}
                </div>
                <div className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => { editDonor(d); window.scrollTo({ top: 0, behavior: "smooth" }); }} title="Edit"
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"><FiEdit2 size={12} /></button>
                  <button type="button" onClick={() => removeDonor(d)} title="Delete"
                    className="rounded-lg border border-red-100 bg-red-50 p-2 text-red-600 hover:bg-red-100"><FiTrash2 size={12} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "needs" && (
        <div className="space-y-3">
          {needForm && (
            <NeedForm key={needForm._id || "new"} initial={needForm}
              onCancel={() => setNeedForm(null)} onSaved={() => { setNeedForm(null); load(); }} />
          )}

          {!loading && needs.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center">
              <FiTarget size={28} className="mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-slate-400">No funding needs yet. Add what you are raising money for.</p>
            </div>
          )}

          {needs.map((n) => {
            const expanded = openNeed === n._id;
            return (
              <div key={n._id} className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-start justify-between gap-4 p-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-black text-slate-900">{n.title}</p>
                      <Pill options={NEED_STATUS} value={n.status} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {[money(n.amount, n.currency), n.sector, n.region,
                        n.deadline && `by ${new Date(n.deadline).toLocaleDateString()}`,
                        n.donorTypes?.length && n.donorTypes.map(typeLabel).join(" / ")].filter(Boolean).join(" · ") || "No details yet"}
                    </p>
                    {n.description && <p className="whitespace-pre-wrap text-[11px] text-slate-500">{n.description}</p>}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => setOpenNeed(expanded ? null : n._id)}
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${expanded ? "bg-slate-900 text-white" : "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"}`}>
                      <FiHeart size={12} /> {expanded ? "Hide donors" : "Matching donors"}
                    </button>
                    <button type="button" onClick={() => { editNeed(n); window.scrollTo({ top: 0, behavior: "smooth" }); }} title="Edit"
                      className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"><FiEdit2 size={12} /></button>
                    <button type="button" onClick={() => removeNeed(n)} title="Delete"
                      className="rounded-lg border border-red-100 bg-red-50 p-2 text-red-600 hover:bg-red-100"><FiTrash2 size={12} /></button>
                  </div>
                </div>
                {expanded && (
                  <div className="border-t border-slate-100 p-4">
                    <Matches needId={n._id} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
