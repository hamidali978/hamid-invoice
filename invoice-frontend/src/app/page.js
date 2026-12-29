"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import {
  Plus,
  X,
  Trash2,
  Loader2,
  FileText,
  Search,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  Eye,
  Pencil,
  MoreHorizontal,
  Calendar,
  Filter,
} from "lucide-react";
import Sidebar from "./components/Sidebar";

const API_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api`;
const PAGE_SIZE = 5;
const emptyItem = { description: "", quantity: 1, unitPrice: 0 };
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time
const newForm = () => ({
  invoiceNumber: "",
  customerId: "",
  invoiceDate: "",
  taxAmount: 0,
  items: [{ ...emptyItem }],
});

const STATUS = {
  Paid: {
    Icon: CheckCircle2,
    text: "text-green-600",
    pill: "bg-green-100",
    card: "to-green-50",
  },
  Pending: {
    Icon: Clock,
    text: "text-orange-600",
    pill: "bg-orange-100",
    card: "to-orange-50",
  },
  Overdue: {
    Icon: AlertTriangle,
    text: "text-red-600",
    pill: "bg-red-100",
    card: "to-red-50",
  },
};

const money = (v) =>
  Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const showDate = (d) =>
  d
    ? d.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
    : "-";
const dayKey = (d) => (d ? d.toLocaleDateString("en-CA") : "");

// Uses invoice.dueDate and invoice.status if your API sends them.
// Otherwise: due = invoice date + 14 days, status = Pending or Overdue.
const enrich = (inv) => {
  const date = inv.invoiceDate ? new Date(inv.invoiceDate) : null;
  let due = inv.dueDate ? new Date(inv.dueDate) : null;
  if (!due && date) {
    due = new Date(date);
    due.setDate(due.getDate() + 14);
  }
  const raw = String(inv.status || "").toLowerCase();
  const status =
    raw === "paid"
      ? "Paid"
      : raw === "overdue" || (due && dayKey(due) < today())
        ? "Overdue"
        : "Pending";
  return { ...inv, date, due, status };
};

const input =
  "w-full min-w-0 rounded-lg border border-violet-100 bg-white px-3 py-2.5 text-base outline-none focus:border-violet-500 sm:text-sm";
const box =
  "flex items-center gap-2 rounded-xl border border-violet-100 bg-white px-4";

export default function Page() {
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState(newForm);
  const [filters, setFilters] = useState({
    search: "",
    from: "",
    to: "",
    status: "All",
  });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [openId, setOpenId] = useState(null);
  const searchRef = useRef(null);

  const getList = async (path, key, setter) => {
    const res = await fetch(`${API_URL}/${path}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || `Failed to fetch ${key}`);
    setter(data[key] || []);
  };

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      await getList("invoices", "invoices", setInvoices);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
    getList("customers", "customers", setCustomers).catch((e) =>
      setError(e.message),
    );
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const setField = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const setItem = (index, field, value) =>
    setForm((f) => ({
      ...f,
      items: f.items.map((it, i) =>
        i === index ? { ...it, [field]: value } : it,
      ),
    }));
  const openModal = () => {
    setError("");
    setMessage("");
    setForm((f) => ({ ...f, invoiceDate: f.invoiceDate || today() }));
    setShowModal(true);
  };
  const closeModal = () => {
    setShowModal(false);
    setError("");
  };

  const subtotal = form.items.reduce(
    (t, i) => t + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
    0,
  );
  const grandTotal = subtotal + (Number(form.taxAmount) || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!form.invoiceNumber.trim())
      return setError("Invoice number is required");
    if (!form.customerId) return setError("Please select a customer");
    const invalid = form.items.some(
      (i) =>
        !i.description.trim() ||
        !Number.isInteger(Number(i.quantity)) ||
        Number(i.quantity) <= 0 ||
        !Number.isFinite(Number(i.unitPrice)) ||
        Number(i.unitPrice) < 0,
    );
    if (invalid)
      return setError("Please enter valid details for every invoice item");

    try {
      setSaving(true);
      const res = await fetch(`${API_URL}/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceNumber: form.invoiceNumber.trim(),
          customerId: Number(form.customerId),
          invoiceDate: form.invoiceDate,
          taxAmount: Number(form.taxAmount),
          items: form.items.map((i) => ({
            description: i.description.trim(),
            quantity: Number(i.quantity),
            unitPrice: Number(i.unitPrice),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create invoice");
      setMessage(data.message || "Invoice created successfully");
      setShowModal(false);
      setForm(newForm());
      await fetchInvoices();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const all = invoices.map(enrich);
  const of = (s) => all.filter((i) => i.status === s);
  const sum = (list) =>
    list.reduce((t, i) => t + Number(i.totalAmount || 0), 0);
  const q = filters.search.toLowerCase().replace(/,/g, "");
  const filtered = all.filter(
    (i) =>
      [i.invoiceNumber, i.Customer?.name, i.totalAmount].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      ) &&
      (filters.status === "All" || i.status === filters.status) &&
      (!filters.from || dayKey(i.date) >= filters.from) &&
      (!filters.to || dayKey(i.date) <= filters.to),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);
  const allChecked =
    rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const pageList = [...Array(pages)]
    .map((_, i) => i + 1)
    .filter((p) => p === 1 || p === pages || Math.abs(p - current) <= 1);

  return (
    <div className="flex min-h-screen flex-col bg-[#fbfaff] text-slate-900 lg:flex-row">
      <Sidebar />

      <main className="min-w-0 flex-1 p-4 md:p-8">
        {/* HEADER */}
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <span className="rounded-2xl bg-violet-100 p-3 text-violet-700 sm:p-4">
              <FileText size={30} />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-indigo-950 sm:text-4xl">
                Invoices
              </h1>
              <p className="text-slate-500">
                Create, manage and track all your invoices in one place.
              </p>
            </div>
          </div>
          <div className="flex w-full items-center gap-2 sm:gap-4 md:w-auto">
            <label className={`${box} min-w-0 flex-1 shadow-sm`}>
              <Search size={18} className="shrink-0" />
              <input
                ref={searchRef}
                value={filters.search}
                onChange={(e) => setFilter("search", e.target.value)}
                placeholder="Search invoices (Ctrl + K)"
                className="w-full min-w-0 py-3 text-base outline-none sm:text-sm md:w-60"
              />
            </label>
            <span className="rounded-xl bg-white p-3 shadow-sm">
              <Bell size={22} />
            </span>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-700 font-bold text-white">
              MH
            </span>
            <ChevronDown size={18} className="hidden sm:block" />
          </div>
        </header>

        {message && (
          <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
            {message}
          </p>
        )}
        {error && !showModal && (
          <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {/* SUMMARY CARDS */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
          <div className="relative flex min-w-0 flex-col items-start gap-3 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 to-violet-900 p-4 text-white shadow-lg sm:flex-row sm:items-center sm:gap-4 sm:p-6">
            <span className="rounded-2xl bg-white/20 p-3 sm:p-4">
              <FileText size={30} />
            </span>
            <div>
              <p className="text-sm">Total Invoices</p>
              <p className="text-4xl font-bold">{all.length}</p>
            </div>
            <svg
              viewBox="0 0 140 60"
              className="absolute bottom-2 right-3 hidden w-36 opacity-70 sm:block"
              aria-hidden="true"
            >
              <path
                d="M2 56C35 55 45 25 70 32S110 8 138 4"
                fill="none"
                stroke="#e9d5ff"
                strokeWidth="3"
              />
            </svg>
          </div>
          {Object.entries(STATUS).map(([name, { Icon, text, pill, card }]) => (
            <div
              key={name}
              className={`flex min-w-0 flex-col items-start gap-3 rounded-2xl border border-violet-100 bg-gradient-to-br from-white ${card} p-4 shadow-sm sm:flex-row sm:items-center sm:gap-4 sm:p-6`}
            >
              <span className={`rounded-2xl p-3 sm:p-4 ${pill} ${text}`}>
                <Icon size={30} />
              </span>
              <div className="min-w-0">
                <p className="text-sm text-indigo-950">{name} Invoices</p>
                <p className="text-3xl font-bold">{of(name).length}</p>
                <p
                  className={`break-words text-sm font-semibold sm:text-base ${text}`}
                >
                  AED {sum(of(name)).toLocaleString("en-US")}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* TABS + ADD */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 pb-3">
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-3">
            {["All", ...Object.keys(STATUS)].map((s) => {
              const Icon = STATUS[s]?.Icon;
              const active = filters.status === s;
              return (
                <button
                  key={s}
                  onClick={() => setFilter("status", s)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-sm font-semibold sm:px-6 ${active ? "bg-violet-700 text-white shadow-lg" : "hover:bg-violet-100"}`}
                >
                  {Icon && (
                    <Icon size={19} className={active ? "" : STATUS[s].text} />
                  )}
                  {s === "All"
                    ? `All Invoices (${all.length})`
                    : `${s} (${of(s).length})`}
                </button>
              );
            })}
          </div>
          <button
            onClick={openModal}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-800 px-7 py-4 font-semibold text-white shadow-lg shadow-violet-300 sm:w-auto"
          >
            <Plus size={20} /> Add Invoice
          </button>
        </div>

        {/* FILTERS */}
        <div className="mb-5 flex flex-wrap gap-4">
          <label className={`${box} w-full sm:w-auto sm:min-w-64 sm:flex-1`}>
            <Search size={19} className="shrink-0" />
            <input
              value={filters.search}
              onChange={(e) => setFilter("search", e.target.value)}
              placeholder="Search by invoice no., client or amount..."
              className="w-full min-w-0 py-3 text-base outline-none sm:text-sm"
            />
          </label>
          <div className={`${box} w-full sm:w-auto`}>
            <Calendar size={19} className="shrink-0" />
            <input
              type="date"
              aria-label="Start date"
              value={filters.from}
              onChange={(e) => setFilter("from", e.target.value)}
              className="w-full min-w-0 py-3 text-sm outline-none sm:w-auto"
            />
            <span>–</span>
            <input
              type="date"
              aria-label="End date"
              value={filters.to}
              onChange={(e) => setFilter("to", e.target.value)}
              className="w-full min-w-0 py-3 text-sm outline-none sm:w-auto"
            />
          </div>
          <label className={`${box} w-full sm:w-auto`}>
            <Filter size={19} />
            <select
              value={filters.status}
              onChange={(e) => setFilter("status", e.target.value)}
              className="w-full bg-white py-3 pr-6 text-base outline-none sm:w-auto sm:text-sm"
            >
              <option value="All">All Status</option>
              {Object.keys(STATUS).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto rounded-2xl border border-violet-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm max-md:block xl:min-w-[850px]">
            <thead className="bg-violet-100/70 text-indigo-950 max-md:hidden">
              <tr>
                <th className="p-2 xl:p-4">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    className="h-5 w-5 accent-violet-700"
                    checked={allChecked}
                    onChange={() =>
                      setSelected(allChecked ? [] : rows.map((r) => r.id))
                    }
                  />
                </th>
                {[
                  "Invoice No.",
                  "Client",
                  "Date",
                  "Due Date",
                  "Amount (AED)",
                  "Status",
                  "Actions",
                ].map((h) => (
                  <th key={h} className="p-2 xl:p-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="max-md:block">
              {loading || !rows.length ? (
                <tr className="max-md:block">
                  <td
                    colSpan="8"
                    className="p-10 text-center text-slate-500 max-md:block"
                  >
                    {loading ? (
                      <Loader2 className="mx-auto animate-spin text-violet-700" />
                    ) : (
                      "No invoices found."
                    )}
                  </td>
                </tr>
              ) : (
                rows.map((inv) => {
                  const { Icon, text, pill } = STATUS[inv.status];
                  return (
                    <Fragment key={inv.id}>
                      <tr className="border-t border-violet-50 hover:bg-violet-50/50 max-md:grid max-md:grid-cols-2 max-md:items-center max-md:py-2">
                        <td className="max-md:p-3 md:p-2 xl:p-4">
                          <input
                            type="checkbox"
                            aria-label={`Select ${inv.invoiceNumber}`}
                            className="h-5 w-5 accent-violet-700"
                            checked={selected.includes(inv.id)}
                            onChange={() =>
                              setSelected((s) =>
                                s.includes(inv.id)
                                  ? s.filter((x) => x !== inv.id)
                                  : [...s, inv.id],
                              )
                            }
                          />
                        </td>
                        <td className="font-bold text-violet-700 max-md:text-right max-md:p-3 md:p-2 xl:p-4">
                          {inv.invoiceNumber}
                        </td>
                        <td className="max-md:col-span-2 max-md:p-3 md:p-2 xl:p-4">
                          <span className="flex items-center gap-3">
                            <span className="rounded-lg bg-violet-100 p-2 text-violet-700 md:max-xl:hidden">
                              <Building2 size={17} />
                            </span>
                            {inv.Customer?.name || "Unknown"}
                          </span>
                        </td>
                        <td
                          data-label="Date"
                          className="max-md:p-3 md:p-2 xl:p-4 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-slate-500 max-md:before:content-[attr(data-label)]"
                        >
                          {showDate(inv.date)}
                        </td>
                        <td
                          data-label="Due Date"
                          className="max-md:p-3 md:p-2 xl:p-4 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-slate-500 max-md:before:content-[attr(data-label)]"
                        >
                          {showDate(inv.due)}
                        </td>
                        <td
                          data-label="Amount (AED)"
                          className="font-bold max-md:p-3 md:p-2 xl:p-4 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-slate-500 max-md:before:content-[attr(data-label)]"
                        >
                          {money(inv.totalAmount)}
                        </td>
                        <td className="max-md:text-right max-md:p-3 md:p-2 xl:p-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${pill} ${text}`}
                          >
                            <Icon size={15} />
                            {inv.status}
                          </span>
                        </td>
                        <td className="max-md:col-span-2 max-md:p-3 md:p-2 xl:p-4">
                          <span className="flex gap-5 text-violet-700 max-md:justify-end md:gap-2 xl:gap-5">
                            <button
                              title="View details"
                              onClick={() =>
                                setOpenId(openId === inv.id ? null : inv.id)
                              }
                            >
                              <Eye size={20} />
                            </button>
                            <button
                              title="Edit (not available yet)"
                              disabled
                              className="opacity-40"
                            >
                              <Pencil size={20} />
                            </button>
                            <button
                              title="More (not available yet)"
                              disabled
                              className="opacity-40"
                            >
                              <MoreHorizontal size={20} />
                            </button>
                          </span>
                        </td>
                      </tr>
                      {openId === inv.id && (
                        <tr className="bg-violet-50 max-md:block">
                          <td
                            colSpan="8"
                            className="px-4 py-3 text-slate-600 max-md:block md:px-16"
                          >
                            {inv.InvoiceItems?.map((it, n) => (
                              <p key={n}>
                                {it.description}: {it.quantity} ×{" "}
                                {money(it.unitPrice)}
                              </p>
                            ))}
                            <p>
                              Subtotal {money(inv.subtotal)}, tax{" "}
                              {money(inv.taxAmount)}
                            </p>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-slate-500">
            Showing {filtered.length ? start + 1 : 0} – {start + rows.length} of{" "}
            {filtered.length} invoices
          </p>
          <div className="flex items-center gap-2">
            <button
              aria-label="Previous page"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
              className="rounded-lg bg-white p-3 shadow-sm disabled:opacity-40"
            >
              <ChevronLeft size={17} />
            </button>
            {pageList.map((p, i) => (
              <Fragment key={p}>
                {p - pageList[i - 1] > 1 && <span>…</span>}
                <button
                  onClick={() => setPage(p)}
                  className={`h-11 w-11 rounded-lg font-semibold ${p === current ? "bg-violet-700 text-white" : "hover:bg-violet-100"}`}
                >
                  {p}
                </button>
              </Fragment>
            ))}
            <button
              aria-label="Next page"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
              className="rounded-lg bg-white p-3 shadow-sm disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </main>

      {/* ADD INVOICE MODAL */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/60 p-2 sm:p-4"
          onMouseDown={(e) =>
            e.target === e.currentTarget && !saving && closeModal()
          }
        >
          <form
            onSubmit={handleSubmit}
            className="max-h-[90dvh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-indigo-950">
                Create New Invoice
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={closeModal}
                disabled={saving}
              >
                <X />
              </button>
            </div>
            {error && (
              <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="grid gap-4 text-sm font-medium md:grid-cols-3">
              <label>
                Invoice Number *
                <input
                  name="invoiceNumber"
                  value={form.invoiceNumber}
                  onChange={setField}
                  placeholder="INV-001"
                  required
                  className={input}
                />
              </label>
              <label>
                Customer *
                <select
                  name="customerId"
                  value={form.customerId}
                  onChange={setField}
                  required
                  className={input}
                >
                  <option value="">Select customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (#{c.id})
                    </option>
                  ))}
                </select>
                {!customers.length && (
                  <span className="text-xs text-red-500">
                    No customers found. Create a customer first.
                  </span>
                )}
              </label>
              <label>
                Invoice Date *
                <input
                  type="date"
                  name="invoiceDate"
                  value={form.invoiceDate}
                  onChange={setField}
                  required
                  className={input}
                />
              </label>
            </div>

            <div className="space-y-2">
              <div className="hidden grid-cols-[1fr_5rem_7rem_6rem_2rem] gap-2 text-xs font-semibold text-slate-500 sm:grid">
                <span>Description</span>
                <span>Quantity</span>
                <span>Unit Price</span>
                <span>Line Total</span>
              </div>
              {form.items.map((it, i) => (
                <div
                  key={i}
                  className="grid grid-cols-2 items-center gap-2 text-sm max-sm:border-b max-sm:border-violet-100 max-sm:pb-3 sm:grid-cols-[1fr_5rem_7rem_6rem_2rem]"
                >
                  <input
                    aria-label="Description"
                    value={it.description}
                    onChange={(e) => setItem(i, "description", e.target.value)}
                    placeholder="Product or service"
                    required
                    className={`${input} max-sm:col-span-2`}
                  />
                  <label className="min-w-0">
                    <span className="text-xs text-slate-500 sm:hidden">
                      Quantity
                    </span>
                    <input
                      aria-label="Quantity"
                      placeholder="Qty"
                      type="number"
                      min="1"
                      step="1"
                      value={it.quantity}
                      onChange={(e) => setItem(i, "quantity", e.target.value)}
                      required
                      className={input}
                    />
                  </label>
                  <label className="min-w-0">
                    <span className="text-xs text-slate-500 sm:hidden">
                      Unit Price
                    </span>
                    <input
                      aria-label="Unit price"
                      placeholder="Price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={it.unitPrice}
                      onChange={(e) => setItem(i, "unitPrice", e.target.value)}
                      required
                      className={input}
                    />
                  </label>
                  <span>
                    <span className="text-slate-500 sm:hidden">Total: </span>
                    {money(it.quantity * it.unitPrice)}
                  </span>
                  <button
                    type="button"
                    title="Remove item"
                    disabled={form.items.length === 1}
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        items: f.items.filter((_, n) => n !== i),
                      }))
                    }
                    className="justify-self-end p-1 text-red-500 disabled:opacity-30"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    items: [...f.items, { ...emptyItem }],
                  }))
                }
                className="flex items-center gap-1 text-sm font-semibold text-violet-700"
              >
                <Plus size={16} /> Add Item
              </button>
            </div>

            <div className="ml-auto w-full space-y-2 text-sm sm:w-72">
              <p className="flex justify-between">
                <span>Subtotal</span>
                <b>{money(subtotal)}</b>
              </p>
              <label className="flex items-center justify-between gap-3">
                Tax amount
                <input
                  name="taxAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.taxAmount}
                  onChange={setField}
                  className={`${input} !w-32 text-right`}
                />
              </label>
              <p className="flex justify-between border-t pt-2 text-lg font-bold text-violet-700">
                <span>Grand Total</span>
                <span>AED {money(grandTotal)}</span>
              </p>
            </div>

            <div className="flex justify-end gap-3 border-t pt-4 text-sm font-semibold">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg border px-5 py-3"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !customers.length}
                className="rounded-lg bg-violet-700 px-6 py-3 text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Create Invoice"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// "use client";

// import { useEffect, useState } from "react";
// import {
//   Plus,
//   X,
//   Trash2,
//   Loader2,
//   RefreshCw,
//   FileText,
//   Search,
//   Receipt,
//   Package,
// } from "lucide-react";

// const API_URL = "http://localhost:5000/api";

// const emptyItem = {
//   description: "",
//   quantity: 1,
//   unitPrice: 0,
// };

// export default function InvoicesPage() {
//   const [invoices, setInvoices] = useState([]);
//   const [customers, setCustomers] = useState([]);

//   const [showModal, setShowModal] = useState(false);
//   const [loading, setLoading] = useState(false);
//   const [saving, setSaving] = useState(false);

//   const [search, setSearch] = useState("");
//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");

//   const [form, setForm] = useState({
//     invoiceNumber: "",
//     customerId: "",
//     invoiceDate: new Date().toISOString().split("T")[0],
//     taxAmount: 0,
//     items: [{ ...emptyItem }],
//   });

//   // FETCH INVOICES
//   const fetchInvoices = async () => {
//     try {
//       setLoading(true);
//       setError("");

//       const response = await fetch(`${API_URL}/invoices`);
//       const data = await response.json();

//       if (!response.ok) {
//         throw new Error(data.message || "Failed to fetch invoices");
//       }

//       setInvoices(data.invoices || []);
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   // FETCH CUSTOMERS
//   const fetchCustomers = async () => {
//     try {
//       const response = await fetch(`${API_URL}/customers`);
//       const data = await response.json();

//       if (!response.ok) {
//         throw new Error(data.message || "Failed to fetch customers");
//       }

//       setCustomers(data.customers || []);
//     } catch (err) {
//       setError(err.message);
//     }
//   };

//   useEffect(() => {
//     fetchInvoices();
//     fetchCustomers();
//   }, []);

//   // FORM INPUT CHANGE
//   const handleChange = (e) => {
//     const { name, value } = e.target;

//     setForm((prev) => ({
//       ...prev,
//       [name]: value,
//     }));
//   };

//   // ITEM INPUT CHANGE
//   const handleItemChange = (index, field, value) => {
//     setForm((prev) => ({
//       ...prev,
//       items: prev.items.map((item, i) =>
//         i === index ? { ...item, [field]: value } : item,
//       ),
//     }));
//   };

//   // ADD ITEM
//   const addItem = () => {
//     setForm((prev) => ({
//       ...prev,
//       items: [...prev.items, { ...emptyItem }],
//     }));
//   };

//   // REMOVE ITEM
//   const removeItem = (index) => {
//     setForm((prev) => ({
//       ...prev,
//       items: prev.items.filter((_, i) => i !== index),
//     }));
//   };

//   // CALCULATIONS
//   const subtotal = form.items.reduce((total, item) => {
//     return total + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
//   }, 0);

//   const tax = Number(form.taxAmount) || 0;
//   const grandTotal = subtotal + tax;

//   // RESET FORM
//   const resetForm = () => {
//     setForm({
//       invoiceNumber: "",
//       customerId: "",
//       invoiceDate: new Date().toISOString().split("T")[0],
//       taxAmount: 0,
//       items: [{ ...emptyItem }],
//     });
//   };

//   // CREATE INVOICE
//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     setError("");
//     setMessage("");

//     if (!form.invoiceNumber.trim()) {
//       setError("Invoice number is required");
//       return;
//     }

//     if (!form.customerId) {
//       setError("Please select a customer");
//       return;
//     }

//     if (
//       form.items.some(
//         (item) =>
//           !item.description.trim() ||
//           !Number.isInteger(Number(item.quantity)) ||
//           Number(item.quantity) <= 0 ||
//           !Number.isFinite(Number(item.unitPrice)) ||
//           Number(item.unitPrice) < 0,
//       )
//     ) {
//       setError("Please enter valid details for every invoice item");
//       return;
//     }

//     try {
//       setSaving(true);

//       const payload = {
//         invoiceNumber: form.invoiceNumber.trim(),
//         customerId: Number(form.customerId),
//         invoiceDate: form.invoiceDate,
//         taxAmount: Number(form.taxAmount),
//         items: form.items.map((item) => ({
//           description: item.description.trim(),
//           quantity: Number(item.quantity),
//           unitPrice: Number(item.unitPrice),
//         })),
//       };

//       const response = await fetch(`${API_URL}/invoices`, {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify(payload),
//       });

//       const data = await response.json();

//       if (!response.ok) {
//         throw new Error(data.message || "Failed to create invoice");
//       }

//       setMessage(data.message || "Invoice created successfully");
//       setShowModal(false);
//       resetForm();

//       await fetchInvoices();
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setSaving(false);
//     }
//   };

//   // SEARCH
//   const filteredInvoices = invoices.filter((invoice) => {
//     const query = search.toLowerCase();

//     return (
//       invoice.invoiceNumber?.toLowerCase().includes(query) ||
//       invoice.Customer?.name?.toLowerCase().includes(query)
//     );
//   });

//   const formatMoney = (value) =>
//     Number(value || 0).toLocaleString("en-US", {
//       minimumFractionDigits: 2,
//       maximumFractionDigits: 2,
//     });

//   return (
//     <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-8">
//       <div className="mx-auto max-w-7xl">
//         {/* HEADER */}
//         <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
//           <div className="flex items-center gap-3">
//             <div className="rounded-xl bg-blue-600 p-3 text-white">
//               <Receipt size={26} />
//             </div>

//             <div>
//               <h1 className="text-2xl font-bold text-slate-900">
//                 Invoice Management
//               </h1>
//               <p className="text-sm text-slate-500">
//                 Manage invoices and invoice items
//               </p>
//             </div>
//           </div>

//           <div className="flex gap-3">
//             <button
//               onClick={fetchInvoices}
//               disabled={loading}
//               className="flex items-center gap-2 rounded-lg border bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
//             >
//               <RefreshCw size={17} />
//               Refresh
//             </button>

//             <button
//               onClick={() => {
//                 setError("");
//                 setMessage("");
//                 setShowModal(true);
//               }}
//               className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
//             >
//               <Plus size={19} />
//               Add Invoice
//             </button>
//           </div>
//         </div>

//         {/* NOTIFICATIONS */}
//         {message && (
//           <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
//             {message}
//           </div>
//         )}

//         {error && !showModal && (
//           <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
//             {error}
//           </div>
//         )}

//         {/* SUMMARY */}
//         <div className="mb-6 grid gap-4 sm:grid-cols-2">
//           <div className="rounded-xl border bg-white p-5 shadow-sm">
//             <p className="text-sm text-slate-500">Total Invoices</p>
//             <p className="mt-2 text-3xl font-bold text-slate-900">
//               {invoices.length}
//             </p>
//           </div>

//           <div className="rounded-xl border bg-white p-5 shadow-sm">
//             <p className="text-sm text-slate-500">Total Invoice Value</p>
//             <p className="mt-2 text-3xl font-bold text-slate-900">
//               {formatMoney(
//                 invoices.reduce(
//                   (sum, invoice) => sum + Number(invoice.totalAmount || 0),
//                   0,
//                 ),
//               )}
//             </p>
//           </div>
//         </div>

//         {/* INVOICE TABLE */}
//         <section className="rounded-2xl border bg-white p-6 shadow-sm">
//           <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
//             <div>
//               <h2 className="text-xl font-bold text-slate-900">All Invoices</h2>
//               <p className="mt-1 text-sm text-slate-500">
//                 View your invoice records
//               </p>
//             </div>

//             <div className="flex items-center gap-2 rounded-lg border px-3">
//               <Search size={17} className="text-slate-400" />
//               <input
//                 value={search}
//                 onChange={(e) => setSearch(e.target.value)}
//                 placeholder="Search invoice..."
//                 className="w-48 py-2.5 text-sm outline-none"
//               />
//             </div>
//           </div>

//           <div className="overflow-x-auto">
//             <table className="w-full text-left text-sm">
//               <thead className="bg-slate-50 text-slate-600">
//                 <tr>
//                   <th className="p-4">Invoice Number</th>
//                   <th className="p-4">Customer</th>
//                   <th className="p-4">Invoice Date</th>
//                   <th className="p-4">Items</th>
//                   <th className="p-4">Subtotal</th>
//                   <th className="p-4">Tax</th>
//                   <th className="p-4">Total</th>
//                 </tr>
//               </thead>

//               <tbody>
//                 {loading ? (
//                   <tr>
//                     <td colSpan="7" className="p-10 text-center">
//                       <Loader2 className="mx-auto animate-spin text-blue-600" />
//                       <p className="mt-2 text-slate-500">Loading invoices...</p>
//                     </td>
//                   </tr>
//                 ) : filteredInvoices.length === 0 ? (
//                   <tr>
//                     <td colSpan="7" className="p-10 text-center text-slate-500">
//                       No invoices found.
//                     </td>
//                   </tr>
//                 ) : (
//                   filteredInvoices.map((invoice) => (
//                     <tr
//                       key={invoice.id}
//                       className="border-t border-slate-100 hover:bg-slate-50"
//                     >
//                       <td className="p-4 font-semibold text-blue-700">
//                         {invoice.invoiceNumber}
//                       </td>

//                       <td className="p-4">
//                         <p className="font-medium text-slate-800">
//                           {invoice.Customer?.name || "Unknown"}
//                         </p>
//                         <p className="text-xs text-slate-500">
//                           {invoice.Customer?.email || ""}
//                         </p>
//                       </td>

//                       <td className="p-4 text-slate-600">
//                         {invoice.invoiceDate
//                           ? new Date(invoice.invoiceDate).toLocaleDateString()
//                           : "-"}
//                       </td>

//                       <td className="p-4">
//                         {invoice.InvoiceItems?.length || 0}
//                       </td>

//                       <td className="p-4">{formatMoney(invoice.subtotal)}</td>

//                       <td className="p-4">{formatMoney(invoice.taxAmount)}</td>

//                       <td className="p-4 font-semibold text-slate-900">
//                         {formatMoney(invoice.totalAmount)}
//                       </td>
//                     </tr>
//                   ))
//                 )}
//               </tbody>
//             </table>
//           </div>
//         </section>
//       </div>

//       {/* ADD INVOICE MODAL */}
//       {showModal && (
//         <div
//           className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
//           onMouseDown={(e) => {
//             if (e.target === e.currentTarget && !saving) {
//               setShowModal(false);
//               setError("");
//             }
//           }}
//         >
//           <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
//             {/* MODAL HEADER */}
//             <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-5">
//               <div>
//                 <h2 className="text-xl font-bold text-slate-900">
//                   Create New Invoice
//                 </h2>
//                 <p className="mt-1 text-sm text-slate-500">
//                   Enter invoice details and add products or services.
//                 </p>
//               </div>

//               <button
//                 onClick={() => {
//                   setShowModal(false);
//                   setError("");
//                 }}
//                 disabled={saving}
//                 className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
//               >
//                 <X size={22} />
//               </button>
//             </div>

//             <form onSubmit={handleSubmit} className="p-6">
//               {error && (
//                 <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
//                   {error}
//                 </div>
//               )}

//               {/* INVOICE DETAILS */}
//               <div className="grid gap-5 md:grid-cols-3">
//                 <div>
//                   <label className="mb-2 block text-sm font-medium text-slate-700">
//                     Invoice Number *
//                   </label>
//                   <input
//                     name="invoiceNumber"
//                     value={form.invoiceNumber}
//                     onChange={handleChange}
//                     placeholder="INV-001"
//                     required
//                     className="w-full rounded-lg border px-3 py-3 text-sm outline-none focus:border-blue-500"
//                   />
//                 </div>

//                 <div>
//                   <label className="mb-2 block text-sm font-medium text-slate-700">
//                     Customer *
//                   </label>
//                   <select
//                     name="customerId"
//                     value={form.customerId}
//                     onChange={handleChange}
//                     required
//                     className="w-full rounded-lg border bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
//                   >
//                     <option value="">Select customer</option>

//                     {customers.map((customer) => (
//                       <option key={customer.id} value={customer.id}>
//                         {customer.name} (#{customer.id})
//                       </option>
//                     ))}
//                   </select>

//                   {customers.length === 0 && (
//                     <p className="mt-1 text-xs text-red-500">
//                       No customers found. Create a customer first.
//                     </p>
//                   )}
//                 </div>

//                 <div>
//                   <label className="mb-2 block text-sm font-medium text-slate-700">
//                     Invoice Date *
//                   </label>
//                   <input
//                     type="date"
//                     name="invoiceDate"
//                     value={form.invoiceDate}
//                     onChange={handleChange}
//                     required
//                     className="w-full rounded-lg border px-3 py-3 text-sm outline-none focus:border-blue-500"
//                   />
//                 </div>
//               </div>

//               {/* ITEMS */}
//               <div className="mt-8">
//                 <div className="mb-4 flex items-center justify-between">
//                   <div>
//                     <h3 className="flex items-center gap-2 font-semibold text-slate-900">
//                       <Package size={19} className="text-blue-600" />
//                       Invoice Items
//                     </h3>
//                     <p className="mt-1 text-xs text-slate-500">
//                       Add products or services to this invoice.
//                     </p>
//                   </div>

//                   <button
//                     type="button"
//                     onClick={addItem}
//                     className="flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
//                   >
//                     <Plus size={16} />
//                     Add Item
//                   </button>
//                 </div>

//                 <div className="overflow-x-auto rounded-lg border">
//                   <table className="w-full min-w-[650px] text-left text-sm">
//                     <thead className="bg-slate-50 text-slate-600">
//                       <tr>
//                         <th className="p-3">Description</th>
//                         <th className="w-24 p-3">Quantity</th>
//                         <th className="w-36 p-3">Unit Price</th>
//                         <th className="w-36 p-3">Line Total</th>
//                         <th className="w-14 p-3"></th>
//                       </tr>
//                     </thead>

//                     <tbody>
//                       {form.items.map((item, index) => {
//                         const lineTotal =
//                           (Number(item.quantity) || 0) *
//                           (Number(item.unitPrice) || 0);

//                         return (
//                           <tr key={index} className="border-t">
//                             <td className="p-3">
//                               <input
//                                 value={item.description}
//                                 onChange={(e) =>
//                                   handleItemChange(
//                                     index,
//                                     "description",
//                                     e.target.value,
//                                   )
//                                 }
//                                 placeholder="Product or service"
//                                 required
//                                 className="w-full rounded-md border px-3 py-2 outline-none focus:border-blue-500"
//                               />
//                             </td>

//                             <td className="p-3">
//                               <input
//                                 type="number"
//                                 min="1"
//                                 step="1"
//                                 value={item.quantity}
//                                 onChange={(e) =>
//                                   handleItemChange(
//                                     index,
//                                     "quantity",
//                                     e.target.value,
//                                   )
//                                 }
//                                 required
//                                 className="w-full rounded-md border px-2 py-2 outline-none focus:border-blue-500"
//                               />
//                             </td>

//                             <td className="p-3">
//                               <input
//                                 type="number"
//                                 min="0"
//                                 step="0.01"
//                                 value={item.unitPrice}
//                                 onChange={(e) =>
//                                   handleItemChange(
//                                     index,
//                                     "unitPrice",
//                                     e.target.value,
//                                   )
//                                 }
//                                 required
//                                 className="w-full rounded-md border px-2 py-2 outline-none focus:border-blue-500"
//                               />
//                             </td>

//                             <td className="p-3 font-medium text-slate-800">
//                               {formatMoney(lineTotal)}
//                             </td>

//                             <td className="p-3">
//                               <button
//                                 type="button"
//                                 onClick={() => removeItem(index)}
//                                 disabled={form.items.length === 1}
//                                 className="rounded-md p-2 text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
//                                 title="Remove item"
//                               >
//                                 <Trash2 size={17} />
//                               </button>
//                             </td>
//                           </tr>
//                         );
//                       })}
//                     </tbody>
//                   </table>
//                 </div>
//               </div>

//               {/* TAX AND TOTAL */}
//               <div className="mt-7 flex flex-col items-end">
//                 <div className="w-full space-y-3 md:w-80">
//                   <div className="flex items-center justify-between text-sm">
//                     <span className="text-slate-500">Subtotal</span>
//                     <span className="font-semibold">
//                       {formatMoney(subtotal)}
//                     </span>
//                   </div>

//                   <div className="flex items-center justify-between gap-4 text-sm">
//                     <label htmlFor="taxAmount" className="text-slate-500">
//                       Tax amount
//                     </label>

//                     <input
//                       id="taxAmount"
//                       name="taxAmount"
//                       type="number"
//                       min="0"
//                       step="0.01"
//                       value={form.taxAmount}
//                       onChange={handleChange}
//                       className="w-36 rounded-md border px-3 py-2 text-right outline-none focus:border-blue-500"
//                     />
//                   </div>

//                   <div className="flex items-center justify-between border-t pt-4">
//                     <span className="font-bold text-slate-900">
//                       Grand Total
//                     </span>
//                     <span className="text-xl font-bold text-blue-700">
//                       {formatMoney(grandTotal)}
//                     </span>
//                   </div>
//                 </div>
//               </div>

//               {/* FOOTER */}
//               <div className="mt-8 flex justify-end gap-3 border-t pt-5">
//                 <button
//                   type="button"
//                   disabled={saving}
//                   onClick={() => {
//                     setShowModal(false);
//                     setError("");
//                   }}
//                   className="rounded-lg border px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
//                 >
//                   Cancel
//                 </button>

//                 <button
//                   type="submit"
//                   disabled={saving || customers.length === 0}
//                   className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
//                 >
//                   {saving ? (
//                     <>
//                       <Loader2 size={17} className="animate-spin" />
//                       Saving...
//                     </>
//                   ) : (
//                     <>
//                       <Plus size={17} />
//                       Create Invoice
//                     </>
//                   )}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}
//     </main>
//   );
// }
