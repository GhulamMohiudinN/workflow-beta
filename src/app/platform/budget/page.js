"use client";
/**
 * Budget management, admin side (platform operator).
 * Verifies donors and companies, approves every funding request before it
 * reaches a donor, releases every donor reply before it reaches the company,
 * and sets the rules that let routine cases go through automatically.
 */
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiCheck, FiLogOut, FiRefreshCw, FiSettings, FiX } from "react-icons/fi";
import { toast } from "../../../components/Toast";
import { budgetAPI } from "../../api/budgetAPI";
import {
  REPLY_LABELS, inputCls, money, range, fmtDate, typeLabel, Tags, Pill, KycBadge, DocumentList,
} from "../../../components/budget/shared";

const statusTone = (s) => (s === "approved" ? "green" : s === "rejected" ? "red" : "amber");
const STATUS_LABEL = { submitted: "Waiting for review", approved: "Approved and sent", rejected: "Rejected" };

function RequestReview({ r, onChanged }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState(null);
  const [chosen, setChosen] = useState(null); // null = keep the company's selection

  const loadMatches = async () => {
    const res = await budgetAPI.adminMatches(r.id);
    if (!res.success) return toast.error(res.error || "Could not load matches");
    setMatches(res.matches || []);
    setChosen(r.donors.filter((d) => d.eligible).map((d) => String(d.donorId)));
  };

  const decide = async (decision) => {
    if (decision === "reject" && !note.trim() && !window.confirm("Reject without a message to the company?")) return;
    setBusy(true);
    const payload = { decision, note };
    if (decision === "approve" && chosen) payload.donorIds = chosen;
    const res = await budgetAPI.adminDecideRequest(r.id, payload);
    setBusy(false);
    if (!res.success) return toast.error(res.error || "Could not save the decision");
    toast.success(decision === "approve" ? "Approved and sent to the donors" : "Request rejected");
    onChanged();
  };

  const decideReply = async (donorId, index, decision) => {
    const payload = { decision };
    if (decision === "withhold") {
      const why = window.prompt("Why is this reply withheld? (only you see this)") ?? null;
      if (why === null) return;
      payload.note = why;
    }
    const res = await budgetAPI.adminDecideReply(r.id, donorId, index, payload);
    if (!res.success) return toast.error(res.error || "Could not save");
    toast.success(decision === "release" ? "Reply passed to the company" : "Reply withheld");
    onChanged();
  };

  return (
    <div className="space-y-4 border-t border-slate-100 p-4">
      {r.automationHeldFor?.length > 0 && (
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <b>Automation held this for you:</b>
          <ul className="ml-4 list-disc">{r.automationHeldFor.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {r.description && <p className="whitespace-pre-wrap text-sm text-slate-700">{r.description}</p>}

      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">Donors chosen by the company</p>
        <div className="space-y-2">
          {r.donors.map((d) => (
            <div key={String(d.donorId)} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <b className="text-sm text-slate-900">{d.name}</b>
                <span className="text-slate-500">{d.ref} · {typeLabel(d.type)}</span>
                <Pill tone={d.score >= 80 ? "green" : d.score >= 50 ? "amber" : "slate"}>{d.score}% fit</Pill>
                {!d.eligible && <Pill tone="red">Not eligible</Pill>}
                {d.sentAt && <Pill tone="blue">Sent {fmtDate(d.sentAt)}</Pill>}
              </div>
              {d.replies.map((x) => (
                <div key={x.index} className="mt-2 rounded-md border border-slate-200 bg-white p-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Pill tone={x.type === "interested" ? "green" : x.type === "declined" ? "red" : "amber"}>{REPLY_LABELS[x.type]}</Pill>
                    <span className="text-slate-400">{fmtDate(x.at)}</span>
                    {x.status === "released" && <Pill tone="green">Passed to company</Pill>}
                    {x.status === "withheld" && <Pill tone="red">Withheld{x.adminNote ? `: ${x.adminNote}` : ""}</Pill>}
                  </div>
                  {x.message && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{x.message}</p>}
                  {x.status === "pending" && (
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={() => decideReply(d.donorId, x.index, "release")}
                        className="flex items-center gap-1 rounded-md bg-green-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-green-800">
                        <FiCheck size={11} /> Pass to company
                      </button>
                      <button type="button" onClick={() => decideReply(d.donorId, x.index, "withhold")}
                        className="flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100">
                        <FiX size={11} /> Withhold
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
        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">Documents</p>
        <DocumentList documents={r.documents} fetchLinks={(docId) => budgetAPI.adminDocument("request", r.id, docId)} />
      </div>

      {r.status === "submitted" && (
        <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
          {r.companyKyc !== "approved" && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              The company is not verified yet. Approve its KYC on the Companies tab before approving this request.
            </p>
          )}
          {!matches ? (
            <button type="button" onClick={loadMatches} className="text-xs font-bold text-blue-700 hover:underline">
              Compare with all verified donors / change who receives it
            </button>
          ) : (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">Who receives it (tick to change):</p>
              {matches.map((m) => {
                const on = chosen.includes(String(m.donorId));
                return (
                  <label key={String(m.donorId)} className="flex cursor-pointer items-start gap-2 rounded-md bg-white p-2 text-xs">
                    <input type="checkbox" checked={on} className="mt-0.5"
                      onChange={() => setChosen(on ? chosen.filter((x) => x !== String(m.donorId)) : [...chosen, String(m.donorId)])} />
                    <span>
                      <b>{m.name}</b> <span className="text-slate-500">{m.ref} · {typeLabel(m.type)} · {m.score}% fit</span>
                      <span className="block text-slate-500">{m.reasons.map((x) => `${x.ok ? "✓" : "✗"} ${x.text}`).join("  ")}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={inputCls}
            placeholder="Message to the company (optional for approval, recommended for rejection)" />
          <div className="flex gap-2">
            <button type="button" disabled={busy || r.companyKyc !== "approved" || (chosen && !chosen.length)} onClick={() => decide("approve")}
              className="flex items-center gap-1.5 rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white hover:bg-green-800 disabled:opacity-50">
              <FiCheck size={14} /> Approve and send
            </button>
            <button type="button" disabled={busy} onClick={() => decide("reject")}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
              <FiX size={14} /> Reject
            </button>
          </div>
        </div>
      )}
      {r.decisionNote && <p className="text-xs text-slate-500"><b>Your message to the company:</b> {r.decisionNote}</p>}
    </div>
  );
}

function RequestsTab({ onCountsChanged }) {
  const [status, setStatus] = useState("todo");
  const [requests, setRequests] = useState([]);
  const [open, setOpen] = useState(null);

  const load = useCallback(async () => {
    const res = await budgetAPI.adminRequests(status === "all" ? "" : status);
    if (res.success) setRequests(res.requests || []); else toast.error(res.error || "Could not load requests");
  }, [status]);
  useEffect(() => {
    let cancelled = false;
    budgetAPI.adminRequests(status === "all" ? "" : status).then((res) => {
      if (cancelled) return;
      if (res.success) setRequests(res.requests || []); else toast.error(res.error || "Could not load requests");
    });
    return () => { cancelled = true; };
  }, [status]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {[["todo", "Needs action"], ["submitted", "Waiting for review"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]].map(([v, l]) => (
          <button key={v} type="button" onClick={() => setStatus(v)}
            className={`rounded-full px-3 py-1 text-xs font-bold ${status === v ? "bg-slate-900 text-white" : "bg-white text-slate-600 border border-slate-200"}`}>{l}</button>
        ))}
      </div>
      {!requests.length && <p className="rounded-xl border-2 border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">Nothing here.</p>}
      {requests.map((r) => {
        const pendingReplies = r.donors.reduce((n, d) => n + d.replies.filter((x) => x.status === "pending").length, 0);
        return (
          <div key={r.id} className="rounded-xl border border-slate-200 bg-white">
            <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} className="flex w-full items-start justify-between gap-3 p-4 text-left">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-black text-slate-900">{r.title}</p>
                  <Pill tone={statusTone(r.status)}>{STATUS_LABEL[r.status]}</Pill>
                  {r.decidedAutomatically && <Pill tone="blue">Automatic</Pill>}
                  {pendingReplies > 0 && <Pill tone="amber">{pendingReplies === 1 ? "1 reply to check" : `${pendingReplies} replies to check`}</Pill>}
                </div>
                <p className="text-xs text-slate-500">
                  <b>{r.companyName}</b> <KycBadge status={r.companyKyc} /> · {[money(r.amount, r.currency), r.sector, r.region, fmtDate(r.createdAt)].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className="shrink-0 text-xs font-bold text-blue-700">{open === r.id ? "Close" : "Review"}</span>
            </button>
            {open === r.id && <RequestReview r={r} onChanged={() => { load(); onCountsChanged(); }} />}
          </div>
        );
      })}
    </div>
  );
}

function DonorsTab({ onCountsChanged }) {
  const [donors, setDonors] = useState([]);
  const load = useCallback(async () => {
    const res = await budgetAPI.adminDonors();
    if (res.success) setDonors(res.donors || []); else toast.error(res.error || "Could not load donors");
  }, []);
  useEffect(() => {
    let cancelled = false;
    budgetAPI.adminDonors().then((res) => { if (!cancelled && res.success) setDonors(res.donors || []); });
    return () => { cancelled = true; };
  }, []);

  const decide = async (d, decision) => {
    const payload = { decision };
    if (decision === "reject") {
      const why = window.prompt("What is missing? The donor will see this.");
      if (!why) return;
      payload.note = why;
    }
    const res = await budgetAPI.adminDonorKyc(d._id, payload);
    if (!res.success) return toast.error(res.error || "Could not save");
    toast.success(decision === "approve" ? `${d.organisationName} is verified` : "Sent back to the donor");
    load(); onCountsChanged();
  };
  const suspend = async (d) => {
    const res = await budgetAPI.adminDonorSuspend(d._id, !d.suspended);
    if (!res.success) return toast.error(res.error || "Could not save");
    load(); onCountsChanged();
  };

  if (!donors.length) return <p className="rounded-xl border-2 border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">No donor has applied yet. Donors apply at /donor/signup.</p>;
  return (
    <div className="space-y-3">
      {donors.map((d) => (
        <div key={d._id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-black text-slate-900">{d.organisationName}</p>
                <span className="text-xs text-slate-500">{d.ref} · {typeLabel(d.type)}</span>
                <KycBadge status={d.kyc.status} />
                {d.suspended && <Pill tone="red">Suspended</Pill>}
                {!d.emailVerified && <Pill tone="amber">Email not confirmed</Pill>}
              </div>
              <p className="text-xs text-slate-500">
                {[d.contactName, d.email, d.phone, d.website, d.country].filter(Boolean).join(" · ")}
              </p>
              <p className="text-xs text-slate-500">{range(d)}{d.regions?.length ? ` · ${d.regions.join(", ")}` : ""}</p>
              <Tags items={d.sectors} />
              {d.about && <p className="text-xs text-slate-600">{d.about}</p>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {d.kyc.status === "pending" && (
                <>
                  <button type="button" onClick={() => decide(d, "approve")} className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-800">Approve KYC</button>
                  <button type="button" onClick={() => decide(d, "reject")} className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100">Reject</button>
                </>
              )}
              {d.kyc.status === "approved" && (
                <button type="button" onClick={() => suspend(d)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
                  {d.suspended ? "Reactivate" : "Suspend"}
                </button>
              )}
            </div>
          </div>
          {d.kyc.note && <p className="text-xs text-red-700">Note sent: {d.kyc.note}</p>}
          <DocumentList documents={d.kyc.documents} fetchLinks={(docId) => budgetAPI.adminDocument("donor", d._id, docId)} />
        </div>
      ))}
    </div>
  );
}

function CompaniesTab({ onCountsChanged }) {
  const [companies, setCompanies] = useState([]);
  const load = useCallback(async () => {
    const res = await budgetAPI.adminCompanies();
    if (res.success) setCompanies(res.companies || []); else toast.error(res.error || "Could not load companies");
  }, []);
  useEffect(() => {
    let cancelled = false;
    budgetAPI.adminCompanies().then((res) => { if (!cancelled && res.success) setCompanies(res.companies || []); });
    return () => { cancelled = true; };
  }, []);

  const decide = async (c, decision) => {
    const payload = { decision };
    if (decision === "reject") {
      const why = window.prompt("What is missing? The company will see this.");
      if (!why) return;
      payload.note = why;
    }
    const res = await budgetAPI.adminCompanyKyc(c.workspaceId, payload);
    if (!res.success) return toast.error(res.error || "Could not save");
    toast.success(decision === "approve" ? `${c.companyName} is verified` : "Sent back to the company");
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
                <button type="button" onClick={() => decide(c, "approve")} className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-800">Approve KYC</button>
                <button type="button" onClick={() => decide(c, "reject")} className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100">Reject</button>
              </div>
            )}
          </div>
          {c.kyc.note && <p className="text-xs text-red-700">Note sent: {c.kyc.note}</p>}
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
  const [s, setS] = useState(settings);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const res = await budgetAPI.adminUpdateSettings(s);
    setBusy(false);
    if (!res.success) return toast.error(res.error || "Could not save");
    toast.success("Automation rules saved");
    onSaved();
  };
  return (
    <div className="max-w-2xl space-y-3">
      <Toggle checked={s.autoApproveRequests} onChange={(v) => setS({ ...s, autoApproveRequests: v })} title="Approve requests automatically when every rule passes"
        text="The company is verified, every selected donor is verified and active, and each one fits at least the minimum below. Anything else waits for you, with the reason shown." />
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-sm font-bold text-slate-900">Minimum fit for automatic approval: {s.minMatchScore}%</label>
        <input type="range" min={0} max={100} step={5} value={s.minMatchScore} onChange={(e) => setS({ ...s, minMatchScore: Number(e.target.value) })} className="mt-2 w-full" />
      </div>
      <Toggle checked={s.autoReleaseReplies} onChange={(v) => setS({ ...s, autoReleaseReplies: v })} title="Pass donor replies to the company automatically"
        text="Off: you read every donor reply first and decide whether it goes to the company." />
      <button type="button" onClick={save} disabled={busy} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
        {busy ? "Saving…" : "Save rules"}
      </button>
    </div>
  );
}

export default function BudgetAdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState("requests");
  const [overview, setOverview] = useState(null);
  const [denied, setDenied] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadOverview = useCallback(async () => {
    const res = await budgetAPI.adminOverview();
    if (res.success) setOverview(res); else if (res.status === 403) setDenied(true); else toast.error(res.error || "Could not load");
  }, []);
  useEffect(() => {
    let cancelled = false;
    budgetAPI.adminOverview().then((res) => {
      if (cancelled) return;
      if (res.success) setOverview(res); else if (res.status === 403) setDenied(true); else toast.error(res.error || "Could not load");
    });
    return () => { cancelled = true; };
  }, [refreshKey]);

  if (denied) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 text-center">
        <div><h1 className="text-xl font-black">Not available to this account</h1>
          <p className="mt-2 text-sm text-slate-500">This console is for the Iris Monde platform admin.</p></div>
      </div>
    );
  }

  const tabs = [
    ["requests", "Requests", overview ? overview.requestsToReview + overview.repliesToCheck : 0],
    ["donors", "Donors", overview?.donorsToVerify || 0],
    ["companies", "Companies", overview?.companiesToVerify || 0],
    ["automation", "Automation", 0],
  ];

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="border-b border-[var(--color-border)] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => router.push("/platform")} title="Client companies"
              className="rounded-lg border border-[var(--color-border)] p-2.5 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]">
              <FiArrowLeft size={15} />
            </button>
            <div>
              <h1 className="text-base font-black leading-tight text-[var(--color-text)]">Budget management</h1>
              <p className="text-xs text-[var(--color-muted)]">
                {overview
                  ? `${overview.requestsToReview} request(s) to review · ${overview.repliesToCheck} with replies to check · ${overview.donorsToVerify + overview.companiesToVerify} KYC to check`
                  : "Loading…"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { setRefreshKey((k) => k + 1); }} title="Refresh"
              className="rounded-lg border border-[var(--color-border)] p-2.5 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]">
              <FiRefreshCw size={15} />
            </button>
            <button type="button" onClick={() => { localStorage.clear(); router.push("/login"); }} title="Sign out"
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
