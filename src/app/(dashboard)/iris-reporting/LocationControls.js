"use client";

/**
 * Which obligations apply to the company, by where it operates.
 *
 * The server decides what is shown (see irisReporting/jurisdiction.js on the
 * backend); these are the pieces to choose the location, see what was hidden
 * and why, and bring any single obligation back.
 */
import { useEffect, useState } from "react";
import { FiEye, FiEyeOff, FiMapPin, FiPlus, FiRotateCcw, FiTrash2, FiX } from "react-icons/fi";
import { toast } from "../../../components/Toast";
import { irisReportingAPI } from "../../api/irisReportingAPI";
import { tr, getLanguage } from "../../../i18n/tr";

const STATE_NAMES = {
  ACT: "Australian Capital Territory",
  NSW: "New South Wales",
  NT: "Northern Territory",
  QLD: "Queensland",
  SA: "South Australia",
  TAS: "Tasmania",
  VIC: "Victoria",
  WA: "Western Australia",
};

/** Country name in the user's language, from its ISO code. */
export function countryName(code) {
  if (!code) return "";
  if (code === "OTHER") return tr("Other country");
  try {
    return new Intl.DisplayNames([getLanguage()], { type: "region" }).of(code) || code;
  } catch {
    return code;
  }
}

/** "Victoria", "Australia", "European Union" or "All locations". */
export function jurisdictionLabel(code) {
  if (!code || code === "ALL") return tr("All locations");
  if (code === "EU") return tr("European Union");
  const [country, state] = code.split("-");
  return state ? tr(STATE_NAMES[state] || state) : countryName(country);
}

/** "Australia (Victoria, New South Wales) · Senegal" */
export function describeLocations(locations = []) {
  return locations
    .map((l) => (l.states?.length
      ? `${countryName(l.country)} (${l.states.map((s) => tr(STATE_NAMES[s] || s)).join(", ")})`
      : countryName(l.country)))
    .join(" · ");
}

export function JurisdictionBadge({ code }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600"
      title={tr("Where this obligation applies")}
    >
      <FiMapPin size={10} />{jurisdictionLabel(code)}
    </span>
  );
}

/** The strip above the tabs: where the company operates, and what that hides. */
export function LocationBar({ location, hiddenCount, showHidden, onToggleHidden, onEdit }) {
  const configured = location?.configured;
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${
      configured ? "border-slate-200 bg-white" : "border-amber-200 bg-amber-50"
    }`}>
      <div className="flex min-w-0 items-start gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${configured ? "bg-blue-50 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
          <FiMapPin size={16} />
        </div>
        <div className="min-w-0">
          {configured ? (
            <>
              <p className="text-sm font-black text-slate-900">
                {tr("Obligations for:")}{" "}<span className="text-blue-700">{describeLocations(location.locations)}</span>
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                {hiddenCount
                  ? tr(hiddenCount > 1 ? "{0} obligations are hidden because they don't apply here." : "{0} obligation is hidden because it doesn't apply here.", [hiddenCount])
                  : tr("Every obligation in your list applies here.")}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-black text-amber-900">{tr("Choose where your organisation operates")}</p>
              <p className="mt-0.5 text-xs font-medium text-amber-800">
                {tr("You're seeing every obligation, including Victorian rules. Set your country and state so only the obligations that apply to you are shown.")}
              </p>
            </>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {hiddenCount > 0 && (
          <button type="button" onClick={onToggleHidden}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
            {showHidden ? <FiEyeOff size={13} /> : <FiEye size={13} />}
            {showHidden ? tr("Hide the list") : tr("Show hidden ({0})", [hiddenCount])}
          </button>
        )}
        <button type="button" onClick={onEdit}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${
            configured ? "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100" : "bg-amber-600 text-white hover:bg-amber-700"
          }`}>
          <FiMapPin size={13} />{configured ? tr("Change location") : tr("Set location")}
        </button>
      </div>
    </div>
  );
}

/** Obligations hidden as not applicable, each with a way back. */
export function HiddenList({ items, busyId, onSetApplicability }) {
  if (!items.length) return null;
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-black uppercase tracking-wider text-slate-500">{tr("Not applicable to your location")}</p>
      <p className="mt-1 text-xs text-slate-500">{tr("These are kept, not deleted. Show one anyway if it does apply to you.")}</p>
      <ul className="mt-3 divide-y divide-slate-200">
        {items.map((h) => (
          <li key={h._id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800">{h.title}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                {h.legislationRef && <span className="font-mono text-blue-500">{h.legislationRef}</span>}
                <JurisdictionBadge code={h.jurisdiction} />
                <span>{h.hiddenReason === "manual" ? tr("Marked not applicable") : tr("Outside your location")}</span>
              </p>
            </div>
            <button type="button" disabled={busyId === h._id}
              onClick={() => onSetApplicability(h, h.hiddenReason === "manual" ? "auto" : "include")}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-white hover:border-blue-200 hover:text-blue-700 disabled:opacity-50">
              {h.hiddenReason === "manual" ? <FiRotateCcw size={12} /> : <FiEye size={12} />}
              {h.hiddenReason === "manual" ? tr("Restore") : tr("Show anyway")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Choose the countries (and Australian states) the company operates in. */
export function LocationModal({ onClose, onSaved }) {
  const [options, setOptions] = useState(null);
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    irisReportingAPI.getLocation().then((res) => {
      if (cancelled) return;
      if (!res.success) {
        toast.error(res.error || tr("Could not load your location."));
        onClose();
        return;
      }
      setOptions({ countries: res.data.countries || [], states: res.data.states || {} });
      setRows(res.data.locations?.length ? res.data.locations : [{ country: "", states: [] }]);
    });
    return () => { cancelled = true; };
  }, [onClose]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !saving) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const update = (i, patch) => setRows((r) => r.map((row, k) => (k === i ? { ...row, ...patch } : row)));
  const toggleState = (i, code) => setRows((r) => r.map((row, k) => {
    if (k !== i) return row;
    const has = row.states.includes(code);
    return { ...row, states: has ? row.states.filter((s) => s !== code) : [...row.states, code] };
  }));

  const save = async (locations) => {
    setSaving(true);
    const res = await irisReportingAPI.setLocation(locations);
    setSaving(false);
    if (!res.success) return toast.error(res.error || tr("Could not save your location."));
    toast.success(locations.length ? tr("Location saved. Your obligations now match where you operate.") : tr("Location cleared. Every obligation is shown again."));
    onSaved();
  };

  const chosen = rows.filter((r) => r.country);
  const used = new Set(rows.map((r) => r.country));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" aria-label={tr("Close")} className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="iris-location-title"
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
        <button type="button" onClick={onClose} aria-label={tr("Close")}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          <FiX size={16} />
        </button>
        <h2 id="iris-location-title" className="pr-8 text-lg font-black text-slate-950">{tr("Where does your organisation operate?")}</h2>
        <p className="mt-1 text-sm text-slate-600">
          {tr("Only obligations that apply in these places are shown, counted and sent as reminders. Nothing is deleted: you can change this at any time.")}
        </p>

        {!options ? (
          <p className="py-8 text-center text-sm font-semibold text-slate-500">{tr("Loading…")}</p>
        ) : (
          <div className="mt-5 space-y-4">
            {rows.map((row, i) => {
              const states = options.states[row.country] || [];
              return (
                <div key={i} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-end gap-2">
                    <label className="flex-1">
                      <span className="text-xs font-bold text-slate-600">{tr("Country")}</span>
                      <select value={row.country}
                        onChange={(e) => update(i, { country: e.target.value, states: [] })}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100">
                        <option value="">{tr("Choose a country")}</option>
                        {options.countries
                          .filter((c) => c === row.country || !used.has(c))
                          .map((c) => ({ c, name: countryName(c) }))
                          .sort((a, b) => (a.c === "OTHER") - (b.c === "OTHER") || a.name.localeCompare(b.name))
                          .map(({ c, name }) => <option key={c} value={c}>{name}</option>)}
                      </select>
                    </label>
                    {rows.length > 1 && (
                      <button type="button" onClick={() => setRows((r) => r.filter((_, k) => k !== i))}
                        aria-label={tr("Remove this country")} title={tr("Remove this country")}
                        className="rounded-lg border border-red-100 p-2.5 text-red-500 hover:bg-red-50">
                        <FiTrash2 size={14} />
                      </button>
                    )}
                  </div>
                  {states.length > 0 && (
                    <fieldset className="mt-3">
                      <legend className="text-xs font-bold text-slate-600">{tr("States and territories")}</legend>
                      <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {states.map((s) => (
                          <label key={s} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
                            <input type="checkbox" checked={row.states.includes(s)} onChange={() => toggleState(i, s)}
                              className="h-4 w-4 rounded border-slate-300 text-blue-700" />
                            {tr(STATE_NAMES[s] || s)}
                          </label>
                        ))}
                      </div>
                      {!row.states.length && (
                        <p className="mt-2 text-xs font-medium text-amber-700">
                          {tr("With no state ticked, only national rules are shown (no state rules such as Victoria's).")}
                        </p>
                      )}
                    </fieldset>
                  )}
                </div>
              );
            })}

            {rows.length < 10 && (
              <button type="button" onClick={() => setRows((r) => [...r, { country: "", states: [] }])}
                className="flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline">
                <FiPlus size={13} />{tr("Add another country")}
              </button>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" disabled={saving} onClick={() => save([])}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 disabled:opacity-50">
                {tr("Show all obligations (no location)")}
              </button>
              <div className="flex gap-2">
                <button type="button" onClick={onClose} disabled={saving}
                  className="whitespace-nowrap rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{tr("Cancel")}</button>
                <button type="button" disabled={saving || !chosen.length}
                  onClick={() => save(chosen.map((r) => ({ country: r.country, states: r.states })))}
                  className="whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
                  {saving ? tr("Saving…") : tr("Save location")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
