"use client";

import { Field, inputCls, useBudgetText } from "../../components/budget/shared";
import { translate } from "../../i18n";

// The same suggestion in every language, so a sector saved in English still
// shows as chosen when the form is read in French, and the other way round.
const SECTOR_NAMES = [translate("en", "budget.sectors"), translate("fr", "budget.sectors")];
const plain = (x) => x.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
const sameSector = (i, text) => SECTOR_NAMES.some((names) => plain(names[i]) === plain(text));

/** The donor's organisation and what it funds. Used at sign-up and in the donor area. */
export default function DonorProfileForm({ form, setForm }) {
  const { t, donorTypes, sectors } = useBudgetText();
  const f = (key) => t(`budget.donor.form.${key}`);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const sectorList = String(form.sectors || "").split(",").map((x) => x.trim()).filter(Boolean);
  const hasSector = (i) => sectorList.some((x) => sameSector(i, x));
  const toggleSector = (i, label) =>
    setForm({ ...form, sectors: (hasSector(i) ? sectorList.filter((x) => !sameSector(i, x)) : [...sectorList, label]).join(", ") });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f("organisationName")}>
          <input value={form.organisationName} onChange={set("organisationName")} placeholder={f("organisationPh")} className={inputCls} />
        </Field>
        <Field label={f("type")}>
          <select value={form.type} onChange={set("type")} className={inputCls}>
            {donorTypes.map((dt) => <option key={dt.value} value={dt.value}>{dt.label}</option>)}
          </select>
        </Field>
        <Field label={f("contactName")}>
          <input value={form.contactName} onChange={set("contactName")} placeholder={f("contactPh")} className={inputCls} />
        </Field>
        <Field label={f("phone")}>
          <input value={form.phone} onChange={set("phone")} placeholder="+61 ..." className={inputCls} />
        </Field>
        <Field label={f("country")}>
          <input value={form.country} onChange={set("country")} placeholder={f("countryPh")} className={inputCls} />
        </Field>
        <Field label={f("website")}>
          <input value={form.website} onChange={set("website")} placeholder="https://" className={inputCls} />
        </Field>
      </div>
      <Field label={f("about")} hint={f("aboutHint")}>
        <textarea value={form.about} onChange={set("about")} rows={3} placeholder={f("aboutPh")} className={inputCls} />
      </Field>
      <Field label={f("sectors")} hint={f("sectorsHint")}>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {sectors.map((s, i) => (
            <button key={s} type="button" onClick={() => toggleSector(i, s)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${hasSector(i) ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"}`}>
              {s}
            </button>
          ))}
        </div>
        <input value={form.sectors} onChange={set("sectors")} placeholder={f("sectorsPh")} className={inputCls} />
      </Field>
      <Field label={f("regions")} hint={f("regionsHint")}>
        <input value={form.regions} onChange={set("regions")} placeholder={f("regionsPh")} className={inputCls} />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label={f("minAmount")}>
          <input value={form.minAmount} onChange={set("minAmount")} inputMode="decimal" placeholder={f("optional")} className={inputCls} />
        </Field>
        <Field label={f("maxAmount")}>
          <input value={form.maxAmount} onChange={set("maxAmount")} inputMode="decimal" placeholder={f("optional")} className={inputCls} />
        </Field>
        <Field label={f("currency")}>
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
