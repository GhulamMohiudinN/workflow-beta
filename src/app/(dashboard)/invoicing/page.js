"use client";

import { tr } from "../../../i18n/tr";
import { useEffect, useMemo, useRef, useState } from "react";
import { FiDownload, FiPlus, FiSend, FiX, FiSave } from "react-icons/fi";
import { toast } from "../../../components/Toast";
import { invoiceAPI } from "../../api/invoiceAPI";
import { authAPI } from "../../api/auth";

const EMPTY_INVOICE = {
  invoiceNumber: "",
  issueDate: "",
  servicePeriod: "",
  currency: "USD",
  supplier: { name: "", abn: "", website: "", address: "" },
  client: { name: "", representative: "", address: "" },
  bank: { bankName: "", accountName: "", bsb: "", accountNumber: "", swift: "" },
  items: [{ description: "", period: "", amount: "" }],
  paymentTerms: "",
  notes: "",
};

/** INV-2026-21 → INV-2026-22 (keeps leading zeros: INV-009 → INV-010); "" if there is no number at the end. */
const nextInvoiceNumber = (current) => {
  const m = /^(.*?)(\d+)$/.exec(String(current || "").trim());
  if (!m) return "";
  const next = String(Number(m[2]) + 1).padStart(m[2].length, "0");
  return m[1] + next;
};

export default function InvoicingPage() {
  const topRef = useRef(null);
  const [invoice, setInvoice] = useState(EMPTY_INVOICE);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [savingDefaults, setSavingDefaults] = useState(false);

  // Supplier and bank details are the same on every invoice, so they are held
  // on the workspace and prefilled here rather than re-keyed each time — which
  // for an account number is how money reaches the wrong account.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ws = await authAPI.getUserWorkspace();
        if (cancelled || !ws) return;
        setInvoice((prev) => ({
          ...prev,
          currency: ws.currency || prev.currency,
          supplier: {
            name: ws.companyName || prev.supplier.name,
            abn: ws.taxId || prev.supplier.abn,
            website: ws.website || prev.supplier.website,
            address: ws.billing?.address || ws.headquarters || prev.supplier.address,
          },
          bank: {
            bankName: ws.billing?.bankName || "",
            accountName: ws.billing?.accountName || "",
            bsb: ws.billing?.bsb || "",
            accountNumber: ws.billing?.accountNumber || "",
            swift: ws.billing?.swift || "",
          },
        }));
      } catch {
        // Prefill is a convenience — a failure here must not block invoicing.
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const saveAsDefaults = async () => {
    setSavingDefaults(true);
    try {
      await authAPI.updateWorkspace({
        billing: { address: invoice.supplier.address, ...invoice.bank },
      });
      toast.success(tr("Saved. These details will prefill on your next invoice."));
    } catch (err) {
      toast.error(err.response?.data?.message || tr("Could not save these details."));
    } finally {
      setSavingDefaults(false);
    }
  };

  const totalAmount = useMemo(
    () => invoice.items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0).toFixed(2),
    [invoice.items]
  );

  // Mirrors buildBankSection on the backend: only populated fields appear, so
  // the preview and the emailed invoice show the same thing.
  const bankRows = useMemo(
    () =>
      [
        ["Bank", invoice.bank.bankName],
        ["Account name", invoice.bank.accountName],
        ["BSB", invoice.bank.bsb],
        ["Account number", invoice.bank.accountNumber],
        ["SWIFT / BIC", invoice.bank.swift],
      ].filter(([, value]) => value),
    [invoice.bank]
  );

  const updateItem = (idx, field, value) => {
    const items = [...invoice.items];
    items[idx] = { ...items[idx], [field]: value };
    setInvoice({ ...invoice, items });
  };

  const addItem = () => setInvoice({ ...invoice, items: [...invoice.items, { description: "", period: "", amount: "" }] });
  const removeItem = (idx) => setInvoice({ ...invoice, items: invoice.items.filter((_, i) => i !== idx) });

  const handleSend = async () => {
    if (!recipientEmail.trim()) return toast.error(tr("Enter a recipient email address"));
    if (!invoice.invoiceNumber.trim()) return toast.error(tr("Invoice number is required"));
    if (!totalAmount || Number(totalAmount) <= 0) return toast.error(tr("Add at least one line item with an amount"));

    setSending(true);
    const res = await invoiceAPI.sendInvoice({
      to: recipientEmail.trim(),
      invoice: { ...invoice, totalAmount },
    });
    setSending(false);
    if (!res.success) return toast.error(res.error || tr("Failed to send invoice"));

    toast.success(tr("Invoice sent to {0}", [recipientEmail]));
    // Ready for the next invoice: keep what is the same every time (supplier,
    // bank, currency, payment terms) and clear what belongs to this one. The
    // next number is suggested so invoices stay in sequence.
    setInvoice((prev) => ({
      ...prev,
      invoiceNumber: nextInvoiceNumber(prev.invoiceNumber),
      issueDate: "",
      servicePeriod: "",
      client: { name: "", representative: "", address: "" },
      items: [{ description: "", period: "", amount: "" }],
      notes: "",
    }));
    setRecipientEmail("");
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    topRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <div ref={topRef} className="mx-auto max-w-5xl scroll-mt-24 space-y-6 pb-16">

      <div>
        <h1 className="text-xl font-black text-slate-900">{tr("Invoicing")}</h1>
        <p className="mt-1 text-sm text-slate-500">{tr("Create a simple invoice, preview it, and email it directly.")}</p>
      </div>

      {/* ── Form ─────────────────────────────────────────────────────────── */}
      <div className="iris-no-print space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={tr("Invoice Number")}>
            <input value={invoice.invoiceNumber} onChange={(e) => setInvoice({ ...invoice, invoiceNumber: e.target.value })}
              placeholder={tr("e.g. INV-2026-001")} className={inputCls} />
          </Field>
          <Field label={tr("Issue Date")}>
            <input type="date" value={invoice.issueDate} onChange={(e) => setInvoice({ ...invoice, issueDate: e.target.value })} className={inputCls} />
          </Field>
          <Field label={tr("Service Period")}>
            <input value={invoice.servicePeriod} onChange={(e) => setInvoice({ ...invoice, servicePeriod: e.target.value })}
              placeholder={tr("e.g. January 2026")} className={inputCls} />
          </Field>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">{tr("Supplier")}</p>
            <Field label={tr("Name")}>
              <input value={invoice.supplier.name} onChange={(e) => setInvoice({ ...invoice, supplier: { ...invoice.supplier, name: e.target.value } })} className={inputCls} />
            </Field>
            <Field label={tr("ABN / Business Number")}>
              <input value={invoice.supplier.abn} onChange={(e) => setInvoice({ ...invoice, supplier: { ...invoice.supplier, abn: e.target.value } })} className={inputCls} />
            </Field>
            <Field label={tr("Address")}>
              <textarea rows={2} value={invoice.supplier.address}
                onChange={(e) => setInvoice({ ...invoice, supplier: { ...invoice.supplier, address: e.target.value } })}
                placeholder={tr("Level 5, 120 Collins Street, Melbourne VIC 3000")}
                className={`${inputCls} resize-y`} />
            </Field>
            <Field label={tr("Website")}>
              <input value={invoice.supplier.website} onChange={(e) => setInvoice({ ...invoice, supplier: { ...invoice.supplier, website: e.target.value } })} className={inputCls} />
            </Field>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">{tr("Client")}</p>
            <Field label={tr("Name")}>
              <input value={invoice.client.name} onChange={(e) => setInvoice({ ...invoice, client: { ...invoice.client, name: e.target.value } })} className={inputCls} />
            </Field>
            <Field label={tr("Represented by")}>
              <input value={invoice.client.representative} onChange={(e) => setInvoice({ ...invoice, client: { ...invoice.client, representative: e.target.value } })} className={inputCls} />
            </Field>
            <Field label={tr("Address")}>
              <textarea rows={2} value={invoice.client.address}
                onChange={(e) => setInvoice({ ...invoice, client: { ...invoice.client, address: e.target.value } })}
                className={`${inputCls} resize-y`} />
            </Field>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-slate-400">{tr("Payment Details")}</p>
              <p className="mt-1 text-xs text-slate-500">{tr("Shown on the invoice so the client knows where to pay. Leave a field blank to omit it.")}</p>
            </div>
            <button type="button" onClick={saveAsDefaults} disabled={savingDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              <FiSave size={12} />
              {savingDefaults ? tr("Saving…") : tr("Save as default")}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { key: "bankName",      label: tr("Bank"),           placeholder: tr("Commonwealth Bank") },
              { key: "accountName",   label: tr("Account Name"),   placeholder: tr("Reseaux Access Pty Ltd") },
              { key: "bsb",           label: "BSB",            placeholder: "063-000" },
              { key: "accountNumber", label: tr("Account Number"), placeholder: "1234 5678" },
              { key: "swift",         label: tr("SWIFT / BIC"),    placeholder: tr("For international payments") },
            ].map((f) => (
              <Field key={f.key} label={f.label}>
                <input value={invoice.bank[f.key]} placeholder={f.placeholder}
                  onChange={(e) => setInvoice({ ...invoice, bank: { ...invoice.bank, [f.key]: e.target.value } })}
                  className={inputCls} />
              </Field>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-wider text-slate-400">{tr("Line Items")}</p>
          <div className="space-y-2">
            {invoice.items.map((item, idx) => (
              <div key={idx} className="flex gap-2">
                <input value={item.description} onChange={(e) => updateItem(idx, "description", e.target.value)}
                  placeholder={tr("Description")} className={`${inputClsFlex} min-w-0 flex-[2]`} />
                <input value={item.period} onChange={(e) => updateItem(idx, "period", e.target.value)}
                  placeholder={tr("Period")} className={`${inputClsFlex} min-w-0 flex-1`} />
                <input value={item.amount} onChange={(e) => updateItem(idx, "amount", e.target.value)}
                  placeholder={tr("Amount")} type="number" step="0.01" className={`${inputClsFlex} w-32 shrink-0`} />
                <button type="button" onClick={() => removeItem(idx)}
                  className="rounded-lg border border-slate-200 bg-white px-3 text-sm text-red-500 hover:bg-red-50">
                  <FiX size={14} />
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={addItem} className="mt-2 flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900">
            <FiPlus size={12} />{" "}{tr("Add line item")}</button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={tr("Currency")}>
            <input value={invoice.currency} onChange={(e) => setInvoice({ ...invoice, currency: e.target.value })} className={inputCls} />
          </Field>
          <Field label={tr("Total (auto-calculated)")}>
            <input value={`${totalAmount} ${invoice.currency}`} disabled className={`${inputCls} bg-slate-50 font-bold`} />
          </Field>
        </div>

        <Field label={tr("Payment Terms")}>
          <input value={invoice.paymentTerms} onChange={(e) => setInvoice({ ...invoice, paymentTerms: e.target.value })}
            placeholder={tr("e.g. Payment due within 14 days of invoice receipt")} className={inputCls} />
        </Field>

        <Field label={tr("Notes (optional)")}>
          <textarea value={invoice.notes} onChange={(e) => setInvoice({ ...invoice, notes: e.target.value })} rows={2} className={inputCls} />
        </Field>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
          <input value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder={tr("Recipient email address")} type="email" className={`${inputCls} max-w-xs`} />
          <button type="button" onClick={handleSend} disabled={sending}
            className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors">
            <FiSend size={14} /> {sending ? tr("Sending…") : tr("Send Invoice")}
          </button>
          <button type="button" onClick={() => window.print()}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors">
            <FiDownload size={14} />{" "}{tr("Print / Save as PDF")}</button>
        </div>
      </div>

      {/* ── Printable preview ────────────────────────────────────────────── */}
      <div className="iris-print-area rounded-2xl border border-slate-200 bg-white p-8">
        <h1 className="text-3xl font-black text-slate-900">{tr("INVOICE")}</h1>
        <div className="mt-2 space-y-0.5 text-xs text-slate-600">
          {invoice.invoiceNumber && <p><strong>{tr("Invoice #:")}</strong> {invoice.invoiceNumber}</p>}
          {invoice.issueDate && <p><strong>{tr("Issue Date:")}</strong> {invoice.issueDate}</p>}
          {invoice.servicePeriod && <p><strong>{tr("Service Period:")}</strong> {invoice.servicePeriod}</p>}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-6">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{tr("Supplier")}</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{invoice.supplier.name || "—"}</p>
            {invoice.supplier.abn && <p className="text-xs text-slate-600">{tr("ABN: {0}", [invoice.supplier.abn])}</p>}
            {invoice.supplier.address && <p className="whitespace-pre-line text-xs text-slate-600">{invoice.supplier.address}</p>}
            {invoice.supplier.website && <p className="text-xs text-slate-600">{invoice.supplier.website}</p>}
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{tr("Client")}</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{invoice.client.name || "—"}</p>
            {invoice.client.representative && <p className="text-xs text-slate-600">{tr("Represented by {0}", [invoice.client.representative])}</p>}
            {invoice.client.address && <p className="whitespace-pre-line text-xs text-slate-600">{invoice.client.address}</p>}
          </div>
        </div>

        <table className="mt-6 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-[10px] font-black uppercase tracking-wider text-slate-400">
              <th className="py-2">{tr("Description")}</th>
              <th className="py-2">{tr("Period")}</th>
              <th className="py-2 text-right">{tr("Amount")}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, idx) => (
              <tr key={idx} className="border-b border-slate-100">
                <td className="py-2">{item.description || "—"}</td>
                <td className="py-2">{item.period || "—"}</td>
                <td className="py-2 text-right">{item.amount || "0"} {invoice.currency}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 text-right">
          <p className="text-xs text-slate-400">{tr("TOTAL DUE")}</p>
          <p className="text-2xl font-black text-slate-900">{totalAmount} {invoice.currency}</p>
        </div>

        {bankRows.length > 0 && (
          <div className="mt-6 border-l-[3px] border-[var(--color-primary)] bg-slate-50 p-4">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{tr("Payment Details")}{invoice.currency ? ` (${invoice.currency})` : ""}
            </p>
            <table className="mt-2 border-collapse">
              <tbody>
                {bankRows.map(([label, value]) => (
                  <tr key={label}>
                    <td className="whitespace-nowrap py-1 pr-3 text-xs text-slate-500">{label}</td>
                    <td className="py-1 text-xs font-bold text-slate-900">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[10px] leading-relaxed text-slate-500">{tr("These account details do not change. If you receive a request to pay a different account, please call us on a number you already hold to verify before paying.")}</p>
          </div>
        )}

        {invoice.paymentTerms && <p className="mt-6 text-xs text-slate-500"><strong>{tr("Payment Terms:")}</strong> {invoice.paymentTerms}</p>}
        {invoice.notes && <p className="mt-2 text-xs text-slate-500">{invoice.notes}</p>}
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none";
// Same look as inputCls, without `w-full` — for inputs inside a flex row,
// where w-full fights with flex-1/flex-[2] sizing and produces broken widths.
const inputClsFlex = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none";

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>
      {children}
    </div>
  );
}
