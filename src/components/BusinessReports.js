"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useAutoRefresh from "../app/utils/useAutoRefresh";
import Link from "next/link";
import { FiDownload, FiFileText, FiPrinter, FiDollarSign, FiPieChart, FiCheck, FiRotateCcw } from "react-icons/fi";
import { tr, dateLocale } from "../i18n/tr";
import { businessReportAPI } from "../app/api/businessReportAPI";
import { Card, CardContent, CardHeader } from "./Card";
import { Button } from "./Button";
import { toast } from "./Toast";
import { workspaceRoleOf } from "../app/utils/permissions";

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(dateLocale("en-US"), { month: "short", day: "numeric", year: "numeric" }) : "—";

// Whole amounts stay whole (25 000 XOF); anything with cents shows both digits.
const money = (amount, currency) => {
  const n = Number(amount || 0);
  const digits = Number.isInteger(n) ? 0 : 2;
  return `${n.toLocaleString(dateLocale("en-US"), { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${currency || ""}`.trim();
};

const STATUS_STYLE = {
  signed: "bg-emerald-50 text-emerald-700",
  paid: "bg-emerald-50 text-emerald-700",
  approved: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  sent: "bg-amber-50 text-amber-700",
  submitted: "bg-amber-50 text-amber-700",
  cancelled: "bg-slate-100 text-slate-600",
  rejected: "bg-red-50 text-red-700",
};

const STATUS_LABEL = {
  signed: () => tr("Signed"),
  pending: () => tr("Waiting for signature"),
  cancelled: () => tr("Cancelled"),
  sent: () => tr("Unpaid"),
  paid: () => tr("Paid"),
  submitted: () => tr("Waiting for review"),
  approved: () => tr("Approved"),
  rejected: () => tr("Rejected"),
};

function StatusPill({ status }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS_STYLE[status] || "bg-slate-100 text-slate-600"}`}>
      {STATUS_LABEL[status]?.() || status}
    </span>
  );
}

function Stat({ label, value, tone = "text-[var(--color-text)]" }) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-soft)] p-3">
      <p className="text-[10px] font-black uppercase tracking-wide text-[var(--color-muted)]">{label}</p>
      <p className={`mt-1 text-lg font-black ${tone}`}>{value}</p>
    </div>
  );
}

function ReportCard({ icon: Icon, title, subtitle, link, linkLabel, children }) {
  return (
    <Card className="break-inside-avoid">
      <CardHeader className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[var(--color-primary)]">
            <Icon size={15} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-[var(--color-text)]">{title}</h3>
            <p className="text-[11px] font-medium text-[var(--color-muted)]">{subtitle}</p>
          </div>
        </div>
        <Link href={link} className="iris-no-print shrink-0 text-[11px] font-bold text-[var(--color-primary)] hover:underline">
          {linkLabel} →
        </Link>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Table({ head, rows, empty }) {
  if (!rows.length) {
    return <p className="py-6 text-center text-sm font-semibold text-[var(--color-faint)]">{empty}</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-[var(--color-border)] text-[10px] font-black uppercase text-[var(--color-muted)]">
            {head.map((h, i) => (
              <th key={i} className={`px-2 py-2 ${h.right ? "text-right" : ""}`}>{h.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">{rows}</tbody>
      </table>
    </div>
  );
}

/**
 * Contract, Invoice and Money management reports for the Reports page, with
 * an Excel download and a print/PDF view. Figures cover the page's period.
 */
export default function BusinessReports({ days }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [updating, setUpdating] = useState("");
  // Only workspace admins see money and invoices; team members get nothing here.
  const [hidden, setHidden] = useState(false);
  const sectionRef = useRef(null);

  // Prints the reports alone, from a hidden frame holding a copy with the
  // app's styles: the PDF starts at the top instead of halfway down a long
  // page, and no pop-up blocker can stop it.
  const printReport = () => {
    const node = sectionRef.current;
    if (!node) return;
    const clone = node.cloneNode(true);
    clone.querySelectorAll(".iris-no-print").forEach((el) => el.remove());
    const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((el) => el.outerHTML).join("");
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    doc.open();
    doc.write(
      `<!doctype html><html lang="${document.documentElement.lang || "en"}"><head><meta charset="utf-8"><title>${tr("Business reports")}</title>${styles}` +
      `<style>body{background:#fff;padding:16px} @page{margin:12mm}</style></head><body>${clone.outerHTML}</body></html>`
    );
    doc.close();
    const go = () => {
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 1000);
    };
    // Give the copied stylesheets a moment to apply before the print dialog.
    setTimeout(go, 400);
  };

  const load = useCallback(async () => {
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      // unreadable: let the server decide
    }
    if (user && workspaceRoleOf(user) !== "admin") {
      setHidden(true);
      return;
    }
    setLoading(true);
    const res = await businessReportAPI.get(days);
    if (res.status === 403) {
      setHidden(true);
      return;
    }
    if (res.success) {
      setReport(res);
      setError("");
    } else {
      setError(res.error);
    }
    setLoading(false);
  }, [days]);

  useEffect(() => {
    const id = window.setTimeout(load, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  // Invoices marked paid, contracts signed and funding decisions show up without a reload.
  useAutoRefresh(async () => {
    const res = await businessReportAPI.get(days);
    if (res.success) setReport(res);
  }, { enabled: !hidden });

  const download = async () => {
    setDownloading(true);
    const res = await businessReportAPI.downloadExcel(days);
    setDownloading(false);
    if (!res.success) toast.error(res.error);
  };

  const togglePaid = async (row) => {
    setUpdating(row.id);
    const next = row.status === "paid" ? "sent" : "paid";
    const res = await businessReportAPI.setInvoiceStatus(row.id, next);
    setUpdating("");
    if (!res.success) return toast.error(res.error);
    toast.success(next === "paid" ? tr("Invoice {0} marked as paid", [row.invoiceNumber]) : tr("Invoice {0} marked as unpaid", [row.invoiceNumber]));
    load();
  };

  if (hidden) return null;

  const c = report?.contracts;
  const inv = report?.invoices;
  const m = report?.money;

  return (
    <section ref={sectionRef} className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-black text-[var(--color-text)]">{tr("Business reports")}</h2>
          <p className="text-xs font-medium text-[var(--color-muted)]">
            {tr("Contracts, invoices and money management · last {0} days", [days])}
          </p>
        </div>
        <div className="iris-no-print flex shrink-0 flex-wrap gap-2">
          <Button variant="outline" icon={FiPrinter} onClick={printReport} disabled={!report}>
            {tr("Print / save as PDF")}
          </Button>
          <Button icon={FiDownload} onClick={download} disabled={downloading || !report}>
            {downloading ? tr("Preparing…") : tr("Download Excel")}
          </Button>
        </div>
      </div>

      {error && (
        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-red-600">{error}</p>
            <Button variant="outline" size="sm" onClick={load}>{tr("Try again")}</Button>
          </CardContent>
        </Card>
      )}

      {loading && !report && (
        <Card><CardContent><p className="py-6 text-center text-sm font-semibold text-[var(--color-muted)]">{tr("Loading…")}</p></CardContent></Card>
      )}

      {report && (
        <div className="space-y-4">
          <ReportCard icon={FiFileText} title={tr("Contract report")} subtitle={tr("Contracts sent for signature")} link="/contracts" linkLabel={tr("Open contracts")}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={tr("Contracts sent")} value={c.summary.total} />
              <Stat label={tr("Contracts signed")} value={c.summary.signed} tone="text-emerald-600" />
              <Stat label={tr("Awaiting signature")} value={c.summary.pending} tone="text-amber-600" />
              <Stat
                label={tr("Average days to sign")}
                value={c.summary.avgDaysToSign == null ? "—" : c.summary.avgDaysToSign}
              />
            </div>
            <Table
              empty={tr("No contracts in this period")}
              head={[{ label: tr("Contract") }, { label: tr("Recipient") }, { label: tr("Status") }, { label: tr("Sent") }, { label: tr("Signed") }]}
              rows={c.rows.map((r) => (
                <tr key={r.id}>
                  <td className="min-w-[9rem] px-2 py-2 font-bold text-[var(--color-text)]">{r.title}</td>
                  <td className="px-2 py-2 text-[var(--color-muted)]">{r.recipientName}<br /><span className="text-[10px]">{r.recipientEmail}</span></td>
                  <td className="whitespace-nowrap px-2 py-2"><StatusPill status={r.status} /></td>
                  <td className="whitespace-nowrap px-2 py-2 text-[var(--color-muted)]">{formatDate(r.sentAt)}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-[var(--color-muted)]">{formatDate(r.signedAt)}</td>
                </tr>
              ))}
            />
          </ReportCard>

          <ReportCard icon={FiDollarSign} title={tr("Invoice report")} subtitle={tr("Invoices sent by email, paid and unpaid")} link="/invoicing" linkLabel={tr("New invoice")}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label={tr("Invoices sent")} value={inv.summary.total} />
              <Stat label={tr("Invoices paid")} value={inv.summary.paid} tone="text-emerald-600" />
              <Stat label={tr("Invoices unpaid")} value={inv.summary.unpaid} tone="text-amber-600" />
            </div>
            {inv.summary.byCurrency.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {inv.summary.byCurrency.map((row) => (
                  <div key={row.currency} className="rounded-lg border border-[var(--color-border)] p-3 text-xs">
                    <p className="font-black text-[var(--color-text)]">{row.currency}</p>
                    <p className="mt-1 text-[var(--color-muted)]">{tr("Invoiced")}: <b className="text-[var(--color-text)]">{money(row.invoiced, row.currency)}</b></p>
                    <p className="text-[var(--color-muted)]">{tr("Paid")}: <b className="text-emerald-600">{money(row.paid, row.currency)}</b></p>
                    <p className="text-[var(--color-muted)]">{tr("Outstanding")}: <b className="text-amber-600">{money(row.outstanding, row.currency)}</b></p>
                  </div>
                ))}
              </div>
            )}
            <Table
              empty={tr("No invoices in this period. Invoices sent from the Invoicing page appear here.")}
              head={[{ label: tr("Invoice #") }, { label: tr("Client") }, { label: tr("Amount"), right: true }, { label: tr("Status") }, { label: tr("Sent") }, { label: "" }]}
              rows={inv.rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-2 py-2 font-bold text-[var(--color-text)]">{r.invoiceNumber}</td>
                  <td className="px-2 py-2 text-[var(--color-muted)]">{r.clientName || "—"}<br /><span className="text-[10px]">{r.sentTo}</span></td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-bold text-[var(--color-text)]">{money(r.totalAmount, r.currency)}</td>
                  <td className="whitespace-nowrap px-2 py-2"><StatusPill status={r.status} />{r.paidAt && <span className="block text-[10px] text-[var(--color-muted)]">{formatDate(r.paidAt)}</span>}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-[var(--color-muted)]">{formatDate(r.sentAt)}</td>
                  <td className="iris-no-print px-2 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => togglePaid(r)}
                      disabled={updating === r.id}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold disabled:opacity-50 ${r.status === "paid" ? "border-[var(--color-border)] text-[var(--color-muted)] hover:bg-[var(--color-bg-soft)]" : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}
                    >
                      {r.status === "paid" ? <><FiRotateCcw size={11} />{tr("Mark unpaid")}</> : <><FiCheck size={11} />{tr("Mark paid")}</>}
                    </button>
                  </td>
                </tr>
              ))}
            />
          </ReportCard>

          <ReportCard icon={FiPieChart} title={tr("Money management report")} subtitle={tr("Funding requests and donor replies")} link="/budget-management" linkLabel={tr("Open budget management")}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={tr("Requests")} value={m.summary.total} />
              <Stat label={tr("Requests approved")} value={m.summary.approved} tone="text-emerald-600" />
              <Stat label={tr("Donors contacted")} value={m.summary.donorsContacted} />
              <Stat label={tr("Interested donors")} value={m.summary.interested} tone="text-emerald-600" />
            </div>
            {m.summary.byCurrency.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {m.summary.byCurrency.map((row) => (
                  <div key={row.currency} className="rounded-lg border border-[var(--color-border)] p-3 text-xs">
                    <p className="font-black text-[var(--color-text)]">{row.currency}</p>
                    <p className="mt-1 text-[var(--color-muted)]">{tr("Requested")}: <b className="text-[var(--color-text)]">{money(row.requested, row.currency)}</b></p>
                    <p className="text-[var(--color-muted)]">{tr("Approved")}: <b className="text-emerald-600">{money(row.approved, row.currency)}</b></p>
                  </div>
                ))}
              </div>
            )}
            <Table
              empty={tr("No funding requests in this period")}
              head={[{ label: tr("Request") }, { label: tr("Amount"), right: true }, { label: tr("Status") }, { label: tr("Donors contacted"), right: true }, { label: tr("Replies"), right: true }, { label: tr("Submitted") }]}
              rows={m.rows.map((r) => (
                <tr key={r.id}>
                  <td className="min-w-[9rem] px-2 py-2 font-bold text-[var(--color-text)]">{r.title}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-bold text-[var(--color-text)]">{r.amount ? money(r.amount, r.currency) : "—"}</td>
                  <td className="whitespace-nowrap px-2 py-2"><StatusPill status={r.status} /></td>
                  <td className="px-2 py-2 text-right text-[var(--color-muted)]">{r.donorsContacted}</td>
                  <td className="px-2 py-2 text-right text-[var(--color-muted)]">
                    {tr("{0} interested · {1} more info · {2} declined", [r.interested, r.moreInfo, r.declined])}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-[var(--color-muted)]">{formatDate(r.submittedAt)}</td>
                </tr>
              ))}
            />
          </ReportCard>
        </div>
      )}
    </section>
  );
}
