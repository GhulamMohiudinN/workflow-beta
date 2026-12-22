"use client";
/**
 * Budget management, admin side (platform operator).
 * Verifies donors and companies, approves every funding request before it
 * reaches a donor, releases every donor reply before it reaches the company,
 * and sets the rules that let routine cases go through automatically.
 */
import { useCallback, useEffect, useState } from "react";
import useAutoRefresh from "../../utils/useAutoRefresh";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiCheck, FiLogOut, FiRefreshCw, FiSend, FiSettings, FiUserPlus, FiX } from "react-icons/fi";
import { toast } from "../../../components/Toast";
import { budgetAPI } from "../../api/budgetAPI";
import {
  inputCls, useBudgetText, Tags, Pill, KycBadge, DocumentList, Field,
} from "../../../components/budget/shared";
import DonorProfileForm, { EMPTY_PROFILE } from "../../donor/DonorProfileForm";
import { LanguageSwitch } from "../../../i18n";

const statusTone = (s) => (s === "approved" ? "green" : s === "rejected" ? "red" : "amber");

function RequestReview({ r, onChanged }) {
  const L = useBudgetText();
  const { t } = L;
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState(null);
  const [chosen, setChosen] = useState(null); // null = keep the company's selection

  const loadMatches = async () => {
    const res = await budgetAPI.adminMatches(r.id);
    if (!res.success) return toast.error(res.error || t("budget.admin.matchesFailed"));
    setMatches(res.matches || []);
    setChosen(r.donors.filter((d) => d.eligible).map((d) => String(d.donorId)));
  };

  const decide = async (decision) => {
    if (decision === "reject" && !note.trim() && !window.confirm(t("budget.admin.rejectNoNote"))) return;
    setBusy(true);
    const payload = { decision, note };
    if (decision === "approve" && chosen) payload.donorIds = chosen;
    const res = await budgetAPI.adminDecideRequest(r.id, payload);
    setBusy(false);
    if (!res.success) return toast.error(res.error || t("budget.admin.decisionFailed"));
    toast.success(t(decision === "approve" ? "budget.admin.approved" : "budget.admin.rejected"));
    onChanged();
  };

  const decideReply = async (donorId, index, decision) => {
    const payload = { decision };
    if (decision === "withhold") {
      const why = window.prompt(t("budget.admin.withholdWhy")) ?? null;
      if (why === null) return;
      payload.note = why;
    }
    const res = await budgetAPI.adminDecideReply(r.id, donorId, index, payload);
    if (!res.success) return toast.error(res.error || t("common.couldNotSave"));
    toast.success(t(decision === "release" ? "budget.admin.replyPassed" : "budget.admin.replyWithheld"));
    onChanged();
  };

  return (
    <div className="space-y-4 border-t border-slate-100 p-4">
      {r.automationHeldFor?.length > 0 && (
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <b>{t("budget.admin.heldTitle")}</b>
          <ul className="ml-4 list-disc">
            {r.automationHeld?.length
              ? r.automationHeld.map((h, i) => <li key={i}>{L.heldText(h)}</li>)
              : r.automationHeldFor.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
      )}
      {r.description && <p className="whitespace-pre-wrap text-sm text-slate-700">{r.description}</p>}

      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">{t("budget.admin.chosenDonors")}</p>
        <div className="space-y-2">
          {r.donors.map((d) => (
            <div key={String(d.donorId)} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <b className="text-sm text-slate-900">{d.name}</b>
                <span className="text-slate-500">{d.ref} · {L.typeLabel(d.type)}</span>
                <Pill tone={d.score >= 80 ? "green" : d.score >= 50 ? "amber" : "slate"}>{t("budget.fitPercent", { score: d.score })}</Pill>
                {!d.eligible && <Pill tone="red">{t("budget.admin.notEligible")}</Pill>}
                {d.sentAt && <Pill tone="blue">{t("budget.admin.sentOn", { date: L.fmtDate(d.sentAt) })}</Pill>}
              </div>
              {d.replies.map((x) => (
                <div key={x.index} className="mt-2 rounded-md border border-slate-200 bg-white p-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Pill tone={x.type === "interested" ? "green" : x.type === "declined" ? "red" : "amber"}>{L.replyLabel(x.type)}</Pill>
                    <span className="text-slate-400">{L.fmtDate(x.at)}</span>
                    {x.status === "released" && <Pill tone="green">{t("budget.admin.passed")}</Pill>}
                    {x.status === "withheld" && <Pill tone="red">{t("budget.admin.withheld")}{x.adminNote ? ` : ${x.adminNote}` : ""}</Pill>}
                  </div>
                  {x.message && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{x.message}</p>}
                  {x.status === "pending" && (
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={() => decideReply(d.donorId, x.index, "release")}
                        className="flex items-center gap-1 rounded-md bg-green-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-green-800">
                        <FiCheck size={11} /> {t("budget.admin.passToCompany")}
                      </button>
                      <button type="button" onClick={() => decideReply(d.donorId, x.index, "withhold")}
                        className="flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100">
                        <FiX size={11} /> {t("budget.admin.withhold")}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">{t("common.documents")}</p>
        <DocumentList documents={r.documents} fetchLinks={(docId) => budgetAPI.adminDocument("request", r.id, docId)} />
      </div>

      {r.status === "submitted" && (
        <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
          {r.companyKyc !== "approved" && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {t("budget.admin.companyNotVerified")}
            </p>
          )}
          {!matches ? (
            <button type="button" onClick={loadMatches} className="text-xs font-bold text-blue-700 hover:underline">
              {t("budget.admin.compare")}
            </button>
          ) : (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">{t("budget.admin.whoReceives")}</p>
              {matches.map((m) => {
                const on = chosen.includes(String(m.donorId));
                return (
                  <label key={String(m.donorId)} className="flex cursor-pointer items-start gap-2 rounded-md bg-white p-2 text-xs">
                    <input type="checkbox" checked={on} className="mt-0.5"
                      onChange={() => setChosen(on ? chosen.filter((x) => x !== String(m.donorId)) : [...chosen, String(m.donorId)])} />
                    <span>
                      <b>{m.name}</b> <span className="text-slate-500">{m.ref} · {L.typeLabel(m.type)} · {t("budget.fitPercent", { score: m.score })}</span>
                      <span className="block text-slate-500">{m.reasons.map((x) => `${x.ok ? "✓" : "✗"} ${L.reasonText(x)}`).join("  ")}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={inputCls}
            placeholder={t("budget.admin.notePh")} />
          <div className="flex gap-2">
            <button type="button" disabled={busy || r.companyKyc !== "approved" || (chosen && !chosen.length)} onClick={() => decide("approve")}
              className="flex items-center gap-1.5 rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white hover:bg-green-800 disabled:opacity-50">
              <FiCheck size={14} /> {t("budget.admin.approveSend")}
            </button>
            <button type="button" disabled={busy} onClick={() => decide("reject")}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
              <FiX size={14} /> {t("budget.admin.reject")}
            </button>
          </div>
        </div>
      )}
      {r.decisionNote && <p className="text-xs text-slate-500"><b>{t("budget.admin.yourMessage")}</b> {r.decisionNote}</p>}
    </div>
  );
}

function RequestsTab({ onCountsChanged }) {
  const L = useBudgetText();
  const { t } = L;
  const [status, setStatus] = useState("todo");
  const [requests, setRequests] = useState([]);
  const [open, setOpen] = useState(null);

  const load = useCallback(async () => {
    const res = await budgetAPI.adminRequests(status === "all" ? "" : status);
    if (res.success) setRequests(res.requests || []); else toast.error(res.error || t("budget.admin.loadRequestsFailed"));
  }, [status, t]);
  useEffect(() => {
    let cancelled = false;
    budgetAPI.adminRequests(status === "all" ? "" : status).then((res) => {
      if (cancelled) return;
      if (res.success) setRequests(res.requests || []); else toast.error(res.error || t("budget.admin.loadRequestsFailed"));
    });
    return () => { cancelled = true; };
  }, [status]);
  // New requests and donor replies appear without a reload.
  useAutoRefresh(async () => {
    const res = await budgetAPI.adminRequests(status === "all" ? "" : status);
    if (res.success) setRequests(res.requests || []);
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {["todo", "submitted", "approved", "rejected", "all"].map((v) => [v, t(`budget.admin.filters.${v}`)]).map(([v, l]) => (
          <button key={v} type="button" onClick={() => setStatus(v)}
            className={`rounded-full px-3 py-1 text-xs font-bold ${status === v ? "bg-slate-900 text-white" : "bg-white text-slate-600 border border-slate-200"}`}>{l}</button>
        ))}
      </div>
      {!requests.length && <p className="rounded-xl border-2 border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">{t("common.nothingHere")}</p>}
      {requests.map((r) => {
        const pendingReplies = r.donors.reduce((n, d) => n + d.replies.filter((x) => x.status === "pending").length, 0);
        return (
          <div key={r.id} className="rounded-xl border border-slate-200 bg-white">
            <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} className="flex w-full items-start justify-between gap-3 p-4 text-left">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-black text-slate-900">{r.title}</p>
                  <Pill tone={statusTone(r.status)}>{t(`budget.admin.status.${r.status}`)}</Pill>
                  {r.decidedAutomatically && <Pill tone="blue">{t("budget.admin.automatic")}</Pill>}
                  {pendingReplies > 0 && <Pill tone="amber">{t("budget.admin.repliesToCheck", { count: pendingReplies })}</Pill>}
                </div>
                <p className="text-xs text-slate-500">
                  <b>{r.companyName}</b> <KycBadge status={r.companyKyc} /> · {[L.money(r.amount, r.currency), r.sector, r.region, L.fmtDate(r.createdAt)].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className="shrink-0 text-xs font-bold text-blue-700">{open === r.id ? t("common.close") : t("common.review")}</span>
            </button>
            {open === r.id && <RequestReview r={r} onChanged={() => { load(); onCountsChanged(); }} />}
          </div>
        );
      })}
    </div>
  );
}

/** The admin adds a donor directly; they get an email to set their password. */
function InviteDonor({ onInvited }) {
  const { t } = useBudgetText();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [busy, setBusy] = useState(false);

  const close = () => { setOpen(false); setEmail(""); setForm(EMPTY_PROFILE); };
  const send = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error(t("budget.admin.invite.needEmail"));
    setBusy(true);
    const res = await budgetAPI.adminInviteDonor({ ...form, email: email.trim() });
    setBusy(false);
    if (!res.success) return toast.error(res.error || t("budget.admin.invite.failed"));
    if (res.emailSent) toast.success(t("budget.admin.invite.sent", { email: res.email }));
    else toast.error(t("budget.admin.invite.notSent", { name: res.organisationName }));
    close();
    onInvited();
  };

  if (!open) {
    return (
      <div className="flex justify-end">
        <button type="button" onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800">
          <FiUserPlus size={14} /> {t("budget.admin.invite.open")}
        </button>
      </div>
    );
  }
  return (
    <form onSubmit={send} className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
      <div>
        <p className="text-sm font-black text-slate-900">{t("budget.admin.invite.title")}</p>
        <p className="mt-1 text-xs text-slate-600">{t("budget.admin.invite.text")}</p>
      </div>
      <Field label={t("budget.admin.invite.email")}>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@organisation.com" className={inputCls} autoFocus />
      </Field>
      <DonorProfileForm form={form} setForm={setForm} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={close} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
          {t("budget.admin.invite.cancel")}
        </button>
        <button type="submit" disabled={busy} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60">
          <FiSend size={14} /> {busy ? t("budget.admin.invite.sending") : t("budget.admin.invite.send")}
        </button>
      </div>
    </form>
  );
}

function DonorsTab({ onCountsChanged }) {
  const L = useBudgetText();
  const { t } = L;
  const [donors, setDonors] = useState([]);
  const load = useCallback(async () => {
    const res = await budgetAPI.adminDonors();
    if (res.success) setDonors(res.donors || []); else toast.error(res.error || t("budget.admin.loadDonorsFailed"));
  }, [t]);
  useEffect(() => {
    let cancelled = false;
    budgetAPI.adminDonors().then((res) => { if (!cancelled && res.success) setDonors(res.donors || []); });
    return () => { cancelled = true; };
  }, []);
  useAutoRefresh(async () => {
    const res = await budgetAPI.adminDonors();
    if (res.success) setDonors(res.donors || []);
  });

  const decide = async (d, decision) => {
    const payload = { decision };
    if (decision === "reject") {
      const why = window.prompt(t("budget.admin.whatMissingDonor"));
      if (!why) return;
      payload.note = why;
    }
    const res = await budgetAPI.adminDonorKyc(d._id, payload);
    if (!res.success) return toast.error(res.error || t("common.couldNotSave"));
    toast.success(decision === "approve" ? t("budget.admin.isVerified", { name: d.organisationName }) : t("budget.admin.sentBackDonor"));
    load(); onCountsChanged();
  };
  const resend = async (d) => {
    const res = await budgetAPI.adminResendDonorInvite(d._id);
    if (!res.success) return toast.error(res.error || t("budget.admin.invite.failed"));
    if (res.emailSent) toast.success(t("budget.admin.invite.resent"));
    else toast.error(t("budget.admin.invite.notSent", { name: res.organisationName }));
    load();
  };
  const suspend = async (d) => {
    const res = await budgetAPI.adminDonorSuspend(d._id, !d.suspended);
    if (!res.success) return toast.error(res.error || t("common.couldNotSave"));
    load(); onCountsChanged();
  };

  const invite = <InviteDonor onInvited={() => { load(); onCountsChanged(); }} />;
  if (!donors.length) {
    return (
      <div className="space-y-3">
        {invite}
        <p className="rounded-xl border-2 border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">{t("budget.admin.noDonors")}</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {invite}
      {donors.map((d) => (
        <div key={d._id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-black text-slate-900">{d.organisationName}</p>
                <span className="text-xs text-slate-500">{d.ref} · {L.typeLabel(d.type)}</span>
                <KycBadge status={d.kyc.status} />
                {d.suspended && <Pill tone="red">{t("budget.donor.suspended")}</Pill>}
                {!d.emailVerified && <Pill tone="amber">{t("budget.admin.emailNotConfirmed")}</Pill>}
                {!d.emailVerified && d.invitedAt && <Pill tone="blue">{t("budget.admin.invite.invitedOn", { date: L.fmtDate(d.invitedAt) })}</Pill>}
              </div>
              <p className="text-xs text-slate-500">
                {[d.contactName, d.email, d.phone, d.website, d.country].filter(Boolean).join(" · ")}
              </p>
              <p className="text-xs text-slate-500">{L.range(d)}{d.regions?.length ? ` · ${d.regions.join(", ")}` : ""}</p>
              <Tags items={d.sectors} />
              {d.about && <p className="text-xs text-slate-600">{d.about}</p>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {!d.emailVerified && d.invitedBy && (
                <button type="button" onClick={() => resend(d)} className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100">
                  <FiSend size={11} /> {t("budget.admin.invite.resend")}
                </button>
              )}
              {d.kyc.status === "pending" && (
                <>
                  <button type="button" onClick={() => decide(d, "approve")} className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-800">{t("budget.admin.approveKyc")}</button>
                  <button type="button" onClick={() => decide(d, "reject")} className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100">{t("budget.admin.reject")}</button>
                </>
              )}
              {d.kyc.status === "approved" && (
                <button type="button" onClick={() => suspend(d)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
                  {d.suspended ? t("budget.admin.reactivate") : t("budget.admin.suspend")}
                </button>
              )}
            </div>
          </div>
          {d.kyc.note && <p className="text-xs text-red-700">{t("budget.admin.noteSent", { note: d.kyc.note })}</p>}
          <DocumentList documents={d.kyc.documents} fetchLinks={(docId) => budgetAPI.adminDocument("donor", d._id, docId)} />
        </div>
      ))}
    </div>
  );
}

function CompaniesTab({ onCountsChanged }) {
  const { t } = useBudgetText();
  const [companies, setCompanies] = useState([]);
  const load = useCallback(async () => {
    const res = await budgetAPI.adminCompanies();
    if (res.success) setCompanies(res.companies || []); else toast.error(res.error || t("budget.admin.loadCompaniesFailed"));
  }, [t]);
  useEffect(() => {
    let cancelled = false;
    budgetAPI.adminCompanies().then((res) => { if (!cancelled && res.success) setCompanies(res.companies || []); });
    return () => { cancelled = true; };
  }, []);
  useAutoRefresh(async () => {
    const res = await budgetAPI.adminCompanies();
    if (res.success) setCompanies(res.companies || []);
  });

  const decide = async (c, decision) => {
    const payload = { decision };
    if (decision === "reject") {
      const why = window.prompt(t("budget.admin.whatMissingCompany"));
      if (!why) return;
      payload.note = why;
    }
    const res = await budgetAPI.adminCompanyKyc(c.workspaceId, payload);
    if (!res.success) return toast.error(res.error || t("common.couldNotSave"));
    toast.success(decision === "approve" ? t("budget.admin.isVerified", { name: c.companyName }) : t("budget.admin.sentBackCompany"));
    load(); onCountsChanged();
  };

  const order = { pending: 0, rejected: 1, not_submitted: 2, approved: 3 };
  return (
    <div className="space-y-3">
      {[...companies].sort((a, b) => order[a.kyc.status] - order[b.kyc.status]).map((c) => (
        <div key={String(c.workspaceId)} className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-sm font-black text-slate-900">{c.companyName}</p>
              <KycBadge status={c.kyc.status} />
            </div>
            {c.kyc.status === "pending" && (
              <div className="flex gap-1.5">
                <button type="button" onClick={() => decide(c, "approve")} className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-800">{t("budget.admin.approveKyc")}</button>
                <button type="button" onClick={() => decide(c, "reject")} className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100">{t("budget.admin.reject")}</button>
              </div>
            )}
          </div>
          {c.kyc.note && <p className="text-xs text-red-700">{t("budget.admin.noteSent", { note: c.kyc.note })}</p>}
          {c.kyc.documents.length > 0 && (
            <DocumentList documents={c.kyc.documents} fetchLinks={(docId) => budgetAPI.adminDocument("company", c.workspaceId, docId)} />
          )}
        </div>
      ))}
    </div>
  );
}

function Toggle({ checked, onChange, title, text }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="mt-1" />
      <span><b className="text-sm text-slate-900">{title}</b><span className="block text-xs text-slate-500">{text}</span></span>
    </label>
  );
}

function AutomationTab({ settings, onSaved }) {
  const { t } = useBudgetText();
  const [s, setS] = useState(settings);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const res = await budgetAPI.adminUpdateSettings(s);
    setBusy(false);
    if (!res.success) return toast.error(res.error || t("common.couldNotSave"));
    toast.success(t("budget.admin.auto.saved"));
    onSaved();
  };
  return (
    <div className="max-w-2xl space-y-3">
      <Toggle checked={s.autoApproveRequests} onChange={(v) => setS({ ...s, autoApproveRequests: v })} title={t("budget.admin.auto.approveTitle")}
        text={t("budget.admin.auto.approveText")} />
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-sm font-bold text-slate-900">{t("budget.admin.auto.minFit", { score: s.minMatchScore })}</label>
        <input type="range" min={0} max={100} step={5} value={s.minMatchScore} onChange={(e) => setS({ ...s, minMatchScore: Number(e.target.value) })} className="mt-2 w-full" />
      </div>
      <Toggle checked={s.autoReleaseReplies} onChange={(v) => setS({ ...s, autoReleaseReplies: v })} title={t("budget.admin.auto.releaseTitle")}
        text={t("budget.admin.auto.releaseText")} />
      <button type="button" onClick={save} disabled={busy} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
        {busy ? t("common.saving") : t("budget.admin.auto.save")}
      </button>
    </div>
  );
}

export default function BudgetAdminPage() {
  const router = useRouter();
  const { t } = useBudgetText();
  const [tab, setTab] = useState("requests");
  const [overview, setOverview] = useState(null);
  const [denied, setDenied] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadOverview = useCallback(async () => {
    const res = await budgetAPI.adminOverview();
    if (res.success) setOverview(res); else if (res.status === 403) setDenied(true); else toast.error(res.error || t("common.couldNotLoad"));
  }, [t]);
  useEffect(() => {
    let cancelled = false;
    budgetAPI.adminOverview().then((res) => {
      if (cancelled) return;
      if (res.success) setOverview(res); else if (res.status === 403) setDenied(true); else toast.error(res.error || t("common.couldNotLoad"));
    });
    return () => { cancelled = true; };
  }, [refreshKey]);
  // Keeps the tab counters current.
  useAutoRefresh(async () => {
    const res = await budgetAPI.adminOverview();
    if (res.success) setOverview(res);
  }, { enabled: !denied });

  if (denied) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 text-center">
        <div><h1 className="text-xl font-black">{t("budget.admin.deniedTitle")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("budget.admin.deniedText")}</p></div>
      </div>
    );
  }

  const tabs = [
    ["requests", t("budget.admin.tabs.requests"), overview ? overview.requestsToReview + overview.repliesToCheck : 0],
    ["donors", t("budget.admin.tabs.donors"), overview?.donorsToVerify || 0],
    ["companies", t("budget.admin.tabs.companies"), overview?.companiesToVerify || 0],
    ["automation", t("budget.admin.tabs.automation"), 0],
  ];

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="border-b border-[var(--color-border)] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => router.push("/platform")} title={t("budget.admin.clientCompanies")}
              className="rounded-lg border border-[var(--color-border)] p-2.5 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]">
              <FiArrowLeft size={15} />
            </button>
            <div>
              <h1 className="text-base font-black leading-tight text-[var(--color-text)]">{t("budget.title")}</h1>
              <p className="text-xs text-[var(--color-muted)]">
                {overview
                  ? t("budget.admin.subtitle", { requests: overview.requestsToReview, replies: overview.repliesToCheck, kyc: overview.donorsToVerify + overview.companiesToVerify })
                  : t("common.loading")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <button type="button" onClick={() => { setRefreshKey((k) => k + 1); }} title={t("common.refresh")}
              className="rounded-lg border border-[var(--color-border)] p-2.5 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]">
              <FiRefreshCw size={15} />
            </button>
            <button type="button" onClick={() => { localStorage.clear(); router.push("/login"); }} title={t("common.signOut")}
              className="rounded-lg border border-[var(--color-border)] p-2.5 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]">
              <FiLogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 sm:w-fit">
          {tabs.map(([key, label, count]) => (
            <button key={key} type="button" onClick={() => setTab(key)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold ${tab === key ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              {key === "automation" && <FiSettings size={13} />} {label}
              {count > 0 && <span className="rounded-full bg-amber-500 px-1.5 text-[10px] text-white">{count}</span>}
            </button>
          ))}
        </div>
        <div key={refreshKey}>
          {tab === "requests" && <RequestsTab onCountsChanged={loadOverview} />}
          {tab === "donors" && <DonorsTab onCountsChanged={loadOverview} />}
          {tab === "companies" && <CompaniesTab onCountsChanged={loadOverview} />}
          {tab === "automation" && overview && <AutomationTab settings={overview.settings} onSaved={loadOverview} />}
        </div>
      </main>
    </div>
  );
}
