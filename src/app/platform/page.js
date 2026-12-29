"use client";

import { tr, dateLocale } from "../../i18n/tr";
import { LanguageSwitch } from "../../i18n";
/**
 * Platform operator console.
 *
 * Deliberately outside the (dashboard) route group: every page in there assumes
 * a workspace, and an operator belongs to none. This is the only screen that
 * can create one.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FiPlus, FiRefreshCw, FiLogOut, FiMail, FiCheck, FiClock, FiX, FiSend, FiKey, FiPieChart, FiEdit2, FiTrash2 } from "react-icons/fi";
import { platformAPI } from "../api/platformAPI";
import { authAPI } from "../api/auth";
import { toast } from "../../components/Toast";
import TwoStepSignIn from "../../components/TwoStepSignIn";

const fmtDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(dateLocale(), { day: "2-digit", month: "short", year: "numeric" });
};

const fmtDateTime = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString(dateLocale(), { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

const EMPTY_FORM = {
  companyName: "",
  adminName: "",
  adminEmail: "",
  industry: "",
  headquarters: "",
  currency: "",
};

/** Pending vs accepted is the one thing worth seeing at a glance — a pending
 *  invitation means nobody can get into that company yet. */
function InvitationBadge({ administrator }) {
  if (!administrator) {
    return <span className="text-xs text-[var(--color-muted)]">{tr("No administrator")}</span>;
  }

  const accepted = administrator.invitationStatus === "accepted";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        accepted
          ? "bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]"
          : "bg-amber-500/10 text-amber-600"
      }`}
    >
      {accepted ? <FiCheck size={12} /> : <FiClock size={12} />}
      {accepted ? tr("Active") : tr("Invitation pending")}
    </span>
  );
}

/** A centred dialog over the console. */
function Dialog({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-base font-black text-[var(--color-text)]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr("Close")}
            className="rounded p-1 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]"
          >
            <FiX size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * Fixes a company after it was created. The usual reason is a mistyped
 * administrator email: the invitation can never arrive, so the corrected
 * address gets a fresh one. Once the administrator has joined, the email is
 * the one they sign in with and is not changed from here.
 */
function EditCompanyDialog({ company, onClose, onSaved }) {
  const accepted = company.administrator?.invitationStatus === "accepted";
  const [values, setValues] = useState({
    companyName: company.companyName || "",
    adminName: company.administrator?.name || "",
    adminEmail: company.administrator?.email || "",
  });
  const [saving, setSaving] = useState(false);
  const emailChanged =
    !accepted && values.adminEmail.trim().toLowerCase() !== (company.administrator?.email || "").toLowerCase();

  const submit = async (event) => {
    event.preventDefault();
    const payload = { companyName: values.companyName };
    if (company.administrator) {
      payload.adminName = values.adminName;
      if (!accepted) payload.adminEmail = values.adminEmail;
    }
    setSaving(true);
    try {
      const result = await platformAPI.updateCompany(company.id, payload);
      if (result.emailChanged && result.invitationSent === false) {
        toast.error(result.message || tr("Saved, but the invitation could not be sent."), { duration: 8000 });
      } else {
        toast.success(result.message || tr("Company updated."));
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || tr("Could not update the company."));
    } finally {
      setSaving(false);
    }
  };

  const field = (key, label, type = "text", disabled = false) => (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-[var(--color-text)]">{label}</span>
      <input
        type={type}
        required
        disabled={disabled}
        value={values[key]}
        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
        className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)] disabled:bg-[var(--color-bg-soft)] disabled:text-[var(--color-muted)]"
      />
    </label>
  );

  return (
    <Dialog title={tr("Edit company")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {field("companyName", tr("Company name"))}
        {company.administrator && (
          <>
            {field("adminName", tr("Administrator name"))}
            {field("adminEmail", tr("Administrator email"), "email", accepted)}
            <p className="text-xs text-[var(--color-muted)]">
              {accepted
                ? tr("The administrator has joined and signs in with this email, so it cannot be changed here.")
                : emailChanged
                  ? tr("A new invitation will be sent to the new address. The old link will stop working.")
                  : tr("If the invitation never arrived, check this address for typos.")}
            </p>
          </>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-bold text-[var(--color-text)] hover:bg-[var(--color-bg-soft)]"
          >
            {tr("Cancel")}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? tr("Saving…") : emailChanged ? tr("Save and send invitation") : tr("Save")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Deleting a company removes everyone and everything in it, so the name must be typed to confirm. */
function DeleteCompanyDialog({ company, onClose, onDeleted }) {
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const matches = typed.trim().toLowerCase() === (company.companyName || "").trim().toLowerCase();

  const submit = async (event) => {
    event.preventDefault();
    if (!matches) return;
    setDeleting(true);
    try {
      const result = await platformAPI.deleteCompany(company.id);
      toast.success(result.message || tr("Company deleted."));
      onDeleted();
    } catch (err) {
      toast.error(err.response?.data?.message || tr("Could not delete the company."));
      setDeleting(false);
    }
  };

  return (
    <Dialog title={tr("Delete company")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-[var(--color-text)]">
          {tr("This permanently deletes {0} and everything in it: its users, processes, IRIS reports, contracts, invoices and uploaded files. This cannot be undone.", [company.companyName])}
        </p>
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-[var(--color-text)]">
            {tr("Type the company name to confirm")}
          </span>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={company.companyName}
            className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-red-500"
          />
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-bold text-[var(--color-text)] hover:bg-[var(--color-bg-soft)]"
          >
            {tr("Cancel")}
          </button>
          <button
            type="submit"
            disabled={!matches || deleting}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-40"
          >
            {deleting ? tr("Deleting…") : tr("Delete permanently")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

const EMPTY_PASSWORDS = { currentPassword: "", newPassword: "", confirmPassword: "" };

/**
 * The platform administrator has no workspace, so the Settings page (where
 * everyone else changes their password) is out of reach. Same rules as there.
 */
function ChangePasswordForm({ onClose }) {
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = values;
    if (newPassword !== confirmPassword) {
      toast.error(tr("New passwords do not match"));
      return;
    }
    if (newPassword.length < 8 || !/\d/.test(newPassword) || !/[a-zA-Z]/.test(newPassword)) {
      toast.error(tr("Password must be at least 8 characters and include a letter and a number"));
      return;
    }
    setSaving(true);
    try {
      await authAPI.changePassword(currentPassword, newPassword);
      toast.success(tr("Password updated. Use the new one next time you sign in."));
      setValues(EMPTY_PASSWORDS);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || tr("Could not change the password."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mb-6 rounded-xl border border-[var(--color-border)] bg-white p-5">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-sm font-black text-[var(--color-text)]">{tr("Change your password")}</h2>
          <p className="mt-1 text-xs text-[var(--color-muted)]">{tr("At least 8 characters, with a letter and a number.")}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]"
        >
          <FiX size={16} />
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { key: "currentPassword", label: tr("Current password"), autoComplete: "current-password" },
          { key: "newPassword", label: tr("New password"), autoComplete: "new-password" },
          { key: "confirmPassword", label: tr("Confirm new password"), autoComplete: "new-password" },
        ].map((field) => (
          <label key={field.key} className="block">
            <span className="mb-1.5 block text-xs font-bold text-[var(--color-text)]">{field.label}</span>
            <input
              type="password"
              required
              autoComplete={field.autoComplete}
              value={values[field.key]}
              onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
              className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
            />
          </label>
        ))}
      </div>

      <div className="mt-5">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
        >
          {saving ? tr("Saving…") : tr("Update password")}
        </button>
      </div>
    </form>
  );
}

export default function PlatformConsole() {
  const router = useRouter();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [resendingId, setResendingId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCompanies(await platformAPI.listCompanies());
      setDenied(false);
    } catch (err) {
      // 403 here means a signed-in user who is not an operator. Showing the
      // real reason beats an empty table that looks like a bug.
      if (err.response?.status === 403) {
        setDenied(true);
      } else {
        toast.error(err.response?.data?.message || tr("Could not load companies."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await platformAPI.createCompany(form);
      // The company is created even when the invitation could not be sent, so
      // this must not read as a clean success — the operator needs to resend.
      if (result.invitationSent === false) {
        toast.error(result.message || tr("Company created, but the invitation could not be sent."), {
          duration: 8000,
        });
      } else {
        toast.success(result.message || tr("Company created."));
      }
      setForm(EMPTY_FORM);
      setFormOpen(false);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || tr("Could not create the company."));
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async (company) => {
    setResendingId(company.id);
    try {
      const result = await platformAPI.resendInvitation(company.id);
      toast.success(result.message || tr("Invitation sent."));
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || tr("Could not send the invitation."));
    } finally {
      setResendingId(null);
    }
  };

  const signOut = () => {
    localStorage.clear();
    router.push("/login");
  };

  const pendingCount = useMemo(
    () => companies.filter((c) => c.administrator?.invitationStatus !== "accepted").length,
    [companies]
  );

  if (denied) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] px-4">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-black text-[var(--color-text)]">{tr("Not available to this account")}</h1>
          <p className="mt-2 text-sm text-[var(--color-muted)]">{tr("This console is for platform operators. Your account administers a workspace, which you can reach from the dashboard.")}</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="mt-5 rounded-lg bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white"
          >{tr("Go to dashboard")}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="border-b border-[var(--color-border)] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="h-9 w-9 shrink-0 rounded-[7px] object-contain" />
            <div>
              <h1 className="text-base font-black leading-tight text-[var(--color-text)]">{tr("Client companies")}</h1>
              <p className="text-xs text-[var(--color-muted)]">
                {companies.length} {companies.length === 1 ? tr("company") : tr("companies")}
                {pendingCount > 0 && tr(" · {0} awaiting first sign-in", [pendingCount])}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={load}
              disabled={loading}
              title={tr("Refresh")}
              className="rounded-lg border border-[var(--color-border)] p-2.5 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)] disabled:opacity-50"
            >
              <FiRefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>
            <LanguageSwitch />
            <button
              onClick={() => router.push("/platform/budget")}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm font-bold text-[var(--color-text)] hover:bg-[var(--color-bg-soft)]"
            >
              <FiPieChart size={15} />
              <span className="hidden sm:inline">{tr("Budget management")}</span>
            </button>
            <button
              onClick={() => setFormOpen((open) => !open)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white hover:opacity-90"
            >
              <FiPlus size={15} />{tr("New company")}</button>
            <button
              onClick={() => setPasswordOpen((open) => !open)}
              title={tr("Change password")}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] p-2.5 text-sm font-bold text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)] sm:px-3"
            >
              <FiKey size={15} />
              <span className="hidden sm:inline">{tr("Change password")}</span>
            </button>
            <button
              onClick={signOut}
              title={tr("Sign out")}
              className="rounded-lg border border-[var(--color-border)] p-2.5 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]"
            >
              <FiLogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {passwordOpen && (
          <>
            <ChangePasswordForm onClose={() => setPasswordOpen(false)} />
            <TwoStepSignIn className="mb-6" />
          </>
        )}

        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="mb-6 rounded-xl border border-[var(--color-border)] bg-white p-5"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-sm font-black text-[var(--color-text)]">{tr("Create a client company")}</h2>
                <p className="mt-1 text-xs text-[var(--color-muted)]">{tr("The administrator receives an invitation and sets their own password. Nobody can sign in to the company until they do.")}</p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded p-1 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]"
              >
                <FiX size={16} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { key: "companyName", label: tr("Company name"), required: true, placeholder: tr("Acme Pty Ltd") },
                { key: "adminEmail", label: tr("Administrator email"), required: true, type: "email", placeholder: "jane@acme.com" },
                { key: "adminName", label: tr("Administrator name"), required: true, placeholder: tr("Jane Smith") },
                { key: "industry", label: tr("Industry"), placeholder: tr("Financial Services") },
                { key: "headquarters", label: tr("Headquarters"), placeholder: tr("Melbourne, Australia") },
                { key: "currency", label: tr("Currency"), placeholder: "AUD" },
              ].map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1.5 block text-xs font-bold text-[var(--color-text)]">
                    {field.label}
                    {field.required && <span className="text-[var(--color-primary)]"> *</span>}
                  </span>
                  <input
                    type={field.type || "text"}
                    required={field.required}
                    value={form[field.key]}
                    placeholder={field.placeholder}
                    onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                    className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
                  />
                </label>
              ))}
            </div>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? tr("Creating…") : tr("Create and send invitation")}
              </button>
              <span className="text-xs text-[var(--color-muted)]">
                <FiMail className="mr-1 inline" size={12} />{tr("The invitation is valid for 7 days.")}</span>
            </div>
          </form>
        )}

        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-soft)] text-left">
                  {["Company", "Administrator", "Status", "Users", "Created", ""].map((h) => (
                    <th
                      key={h || "actions"}
                      className="whitespace-nowrap px-4 py-3 text-xs font-black uppercase tracking-wide text-[var(--color-muted)]"
                    >
                      {tr(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-[var(--color-muted)]">{tr("Loading…")}</td>
                  </tr>
                ) : companies.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center">
                      <p className="text-sm font-semibold text-[var(--color-text)]">{tr("No companies yet")}</p>
                      <p className="mt-1 text-xs text-[var(--color-muted)]">{tr("Create one to invite its first administrator.")}</p>
                    </td>
                  </tr>
                ) : (
                  companies.map((company) => (
                    <tr
                      key={company.id}
                      className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-bg-soft)]"
                    >
                      <td className="px-4 py-3">
                        <div className="font-bold text-[var(--color-text)]">{company.companyName}</div>
                        {company.industry && (
                          <div className="text-xs text-[var(--color-muted)]">{company.industry}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {company.administrator ? (
                          <>
                            <div className="text-[var(--color-text)]">{company.administrator.name}</div>
                            <div className="text-xs text-[var(--color-muted)]">
                              {company.administrator.email}
                            </div>
                          </>
                        ) : (
                          <span className="text-[var(--color-muted)]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <InvitationBadge administrator={company.administrator} />
                        {company.administrator?.invitationStatus !== "accepted" &&
                          company.administrator?.invitationSentAt && (
                            <div className="mt-1 text-[11px] text-[var(--color-muted)]">
                              {tr("Sent {0}", [fmtDateTime(company.administrator.invitationSentAt)])}
                            </div>
                          )}
                      </td>
                      <td className="px-4 py-3 text-[var(--color-text)]">{company.userCount}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-[var(--color-muted)]">
                        {fmtDate(company.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {company.administrator &&
                            company.administrator.invitationStatus !== "accepted" && (
                              <button
                                onClick={() => resend(company)}
                                disabled={resendingId === company.id}
                                title={tr("Send a fresh invitation")}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-bold text-[var(--color-text)] hover:bg-[var(--color-bg-soft)] disabled:opacity-50"
                              >
                                <FiSend size={12} />
                                {resendingId === company.id ? tr("Sending…") : tr("Resend")}
                              </button>
                            )}
                          <button
                            onClick={() => setEditing(company)}
                            title={tr("Edit company")}
                            aria-label={tr("Edit company")}
                            className="rounded-lg p-2 text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)] hover:text-[var(--color-primary)]"
                          >
                            <FiEdit2 size={14} />
                          </button>
                          <button
                            onClick={() => setDeleting(company)}
                            title={tr("Delete company")}
                            aria-label={tr("Delete company")}
                            className="rounded-lg p-2 text-[var(--color-muted)] hover:bg-red-50 hover:text-red-600"
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {editing && (
        <EditCompanyDialog
          company={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
      {deleting && (
        <DeleteCompanyDialog
          company={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            load();
          }}
        />
      )}
    </div>
  );
}
