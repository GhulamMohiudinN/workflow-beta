"use client";
/**
 * The donor / investor area: verification, profile, and the funding requests
 * the Iris Monde admin has approved for this donor. Replies go to the admin,
 * who passes them to the company.
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiInbox, FiLogOut, FiSend, FiUser } from "react-icons/fi";
import { toast } from "../../components/Toast";
import { budgetAPI } from "../api/budgetAPI";
import { homeRouteFor } from "../utils/homeRoute";
import { disconnectSocket } from "../utils/socket";
import {
  REPLY_LABELS, inputCls, money, fmtDate, Pill, KycBadge, KycPanel, DocumentList,
} from "../../components/budget/shared";
import DonorProfileForm, { profileToForm } from "./DonorProfileForm";

const REPLY_STATUS = {
  pending: ["Waiting for the admin", "amber"],
  released: ["Delivered to the company", "green"],
  withheld: ["Not delivered", "red"],
};

function ReplyBox({ request, onSent }) {
  const [type, setType] = useState("interested");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (type !== "interested" && !message.trim()) return toast.error("Add a short message with your reply");
    setBusy(true);
    const res = await budgetAPI.donorReply(request.id, { type, message });
    setBusy(false);
    if (!res.success) return toast.error(res.error || "Could not send the reply");
    toast.success("Reply sent to the Iris Monde admin");
    setMessage("");
    onSent();
  };
  return (
    <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/40 p-3">
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(REPLY_LABELS).map(([value, label]) => (
          <button key={value} type="button" onClick={() => setType(value)}
            className={`rounded-full border px-3 py-1 text-xs font-bold ${type === value ? "border-blue-700 bg-blue-700 text-white" : "border-slate-200 bg-white text-slate-600"}`}>
            {label}
          </button>
        ))}
      </div>
      <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} className={inputCls}
        placeholder="Your message. The admin reads it before it goes to the company." />
      <button type="button" onClick={send} disabled={busy}
        className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
        <FiSend size={13} /> {busy ? "Sending…" : "Send reply"}
      </button>
    </div>
  );
}

export default function DonorArea() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState("requests");
  const [saving, setSaving] = useState(false);

  const fetchAll = () => Promise.all([budgetAPI.donorMe(), budgetAPI.donorRequests()]);
  const apply = ([me, reqs]) => {
    if (!me.success) { toast.error(me.error || "Could not load your profile"); return; }
    setProfile(me.profile);
    setForm(profileToForm(me.profile));
    if (reqs.success) setRequests(reqs.requests || []);
    if (!me.profile.eligible) setTab("profile");
  };
  const load = () => fetchAll().then(apply);

  useEffect(() => {
    let cancelled = false;
    let user = null;
    try { user = JSON.parse(localStorage.getItem("user") || "null"); } catch (_) { user = null; }
    if (!user || user.userType !== "donor") {
      router.replace(user ? homeRouteFor(user, null) : "/login");
      return undefined;
    }
    fetchAll().then((res) => { if (!cancelled) { apply(res); setReady(true); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signOut = () => {
    localStorage.clear();
    disconnectSocket();
    router.push("/login");
  };

  const submitKyc = async (files) => {
    const res = await budgetAPI.donorKyc(files);
    if (!res.success) { toast.error(res.error || "Upload failed"); return false; }
    toast.success("Documents sent to the Iris Monde admin");
    setProfile(res.profile);
    return true;
  };

  const save = async () => {
    setSaving(true);
    const res = await budgetAPI.donorUpdate(form);
    setSaving(false);
    if (!res.success) return toast.error(res.error || "Could not save");
    toast.success("Profile saved");
    setProfile(res.profile);
  };

  if (!ready || !profile) return null;
  const tabCls = (t) => `flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold ${tab === t ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`;

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="border-b border-[var(--color-border)] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Iris Monde" className="h-9 w-9 rounded-[7px] object-contain" />
            <div>
              <p className="text-base font-black leading-tight text-slate-900">{profile.organisationName}</p>
              <p className="text-xs text-slate-500">Donor area · {profile.ref}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <KycBadge status={profile.kyc.status} />
            {profile.suspended && <Pill tone="red">Suspended</Pill>}
            <button type="button" onClick={signOut} title="Sign out" className="rounded-lg border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50">
              <FiLogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        {!profile.eligible && (
          <KycPanel kyc={profile.kyc} who="Your organisation" onSubmit={submitKyc} fetchLinks={(id) => budgetAPI.donorKycDocument(id)} />
        )}

        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 sm:w-fit">
          <button type="button" className={tabCls("requests")} onClick={() => setTab("requests")}><FiInbox size={14} /> Funding requests</button>
          <button type="button" className={tabCls("profile")} onClick={() => setTab("profile")}><FiUser size={14} /> Profile</button>
        </div>

        {tab === "requests" && (
          <div className="space-y-3">
            {!profile.eligible && (
              <p className="rounded-xl border-2 border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
                Funding requests appear here once your organisation is verified.
              </p>
            )}
            {profile.eligible && !requests.length && (
              <p className="rounded-xl border-2 border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
                No funding requests yet. You will see requests here once the admin approves them for you.
              </p>
            )}
            {requests.map((r) => (
              <div key={r.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-black text-slate-900">{r.title}</p>
                    <span className="text-xs text-slate-500">from <b>{r.companyName}</b></span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {[money(r.amount, r.currency), r.sector, r.region, r.deadline && `by ${fmtDate(r.deadline)}`, `received ${fmtDate(r.sentAt)}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {r.description && <p className="whitespace-pre-wrap text-sm text-slate-700">{r.description}</p>}
                <DocumentList documents={r.documents} fetchLinks={(docId) => budgetAPI.donorRequestDocument(r.id, docId)} />
                {r.replies.map((x, i) => {
                  const [label, tone] = REPLY_STATUS[x.status] || REPLY_STATUS.pending;
                  return (
                    <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <b>Your reply: {REPLY_LABELS[x.type]}</b> <Pill tone={tone}>{label}</Pill> <span className="text-slate-400">{fmtDate(x.at)}</span>
                      </div>
                      {x.message && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{x.message}</p>}
                    </div>
                  );
                })}
                {!profile.suspended && <ReplyBox request={r} onSent={load} />}
              </div>
            ))}
          </div>
        )}

        {tab === "profile" && form && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <DonorProfileForm form={form} setForm={setForm} />
            <button type="button" onClick={save} disabled={saving}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50">
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
