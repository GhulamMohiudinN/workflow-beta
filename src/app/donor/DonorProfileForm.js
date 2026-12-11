"use client";

import { DONOR_TYPES, SECTORS, Field, inputCls } from "../../components/budget/shared";

/** The donor's organisation and what it funds. Used at sign-up and in the donor area. */
export default function DonorProfileForm({ form, setForm }) {
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const sectorList = String(form.sectors || "").split(",").map((x) => x.trim()).filter(Boolean);
  const hasSector = (s) => sectorList.some((x) => x.toLowerCase() === s.toLowerCase());
  const toggleSector = (s) =>
    setForm({ ...form, sectors: (hasSector(s) ? sectorList.filter((x) => x.toLowerCase() !== s.toLowerCase()) : [...sectorList, s]).join(", ") });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Organisation name">
          <input value={form.organisationName} onChange={set("organisationName")} placeholder="e.g. Baobab Microfinance" className={inputCls} />
        </Field>
        <Field label="Type">
          <select value={form.type} onChange={set("type")} className={inputCls}>
            {DONOR_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Contact person">
          <input value={form.contactName} onChange={set("contactName")} placeholder="Full name" className={inputCls} />
        </Field>
        <Field label="Phone">
          <input value={form.phone} onChange={set("phone")} placeholder="+61 ..." className={inputCls} />
        </Field>
        <Field label="Country">
          <input value={form.country} onChange={set("country")} placeholder="e.g. Australia" className={inputCls} />
        </Field>
        <Field label="Website">
          <input value={form.website} onChange={set("website")} placeholder="https://" className={inputCls} />
        </Field>
      </div>
      <Field label="About your organisation" hint="Companies see this short description instead of your name and contact details.">
        <textarea value={form.about} onChange={set("about")} rows={3} placeholder="e.g. We fund women-led small businesses in West Africa..." className={inputCls} />
      </Field>
      <Field label="Sectors you fund" hint="Tap a suggestion or type your own, separated by commas. Leave empty if you fund any sector.">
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
      <Field label="Regions or countries you fund" hint='Separated by commas. Write "Global" if you fund anywhere.'>
        <input value={form.regions} onChange={set("regions")} placeholder="Senegal, West Africa" className={inputCls} />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Minimum amount">
          <input value={form.minAmount} onChange={set("minAmount")} inputMode="decimal" placeholder="Optional" className={inputCls} />
        </Field>
        <Field label="Maximum amount">
          <input value={form.maxAmount} onChange={set("maxAmount")} inputMode="decimal" placeholder="Optional" className={inputCls} />
        </Field>
        <Field label="Currency">
          <input value={form.currency} onChange={set("currency")} maxLength={3} className={`${inputCls} uppercase`} />
        </Field>
      </div>
    </div>
  );
}

export const EMPTY_PROFILE = {
  organisationName: "", type: "bank", contactName: "", phone: "", country: "", website: "",
  about: "", sectors: "", regions: "", minAmount: "", maxAmount: "", currency: "AUD",
};

export const profileToForm = (p) => ({
  ...EMPTY_PROFILE,
  ...Object.fromEntries(Object.keys(EMPTY_PROFILE).map((k) => [k, p?.[k] ?? EMPTY_PROFILE[k]])),
  sectors: (p?.sectors || []).join(", "),
  regions: (p?.regions || []).join(", "),
  minAmount: p?.minAmount ?? "",
  maxAmount: p?.maxAmount ?? "",
});
