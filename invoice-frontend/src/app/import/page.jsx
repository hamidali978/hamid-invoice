"use client";

import { useState } from "react";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  Loader2,
  FileText,
  Home,
  Users,
  Package,
  CreditCard,
  BarChart3,
  Settings,
  Bell,
  ChevronDown,
  Rows3,
} from "lucide-react";

// const API_URL = "http://localhost:5000/api/invoices/import";
const API_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/invoices/import`;

const NAV = [
  ["Invoices", FileText, "/invoices"],
  ["Clients", Users, "/customers"],
  // ["Products", Package, "/products"],
  // ["Payments", CreditCard, "/payments"],
  // ["Reports", BarChart3, "/reports"],
  ["Import", Home, "/import"],
  // ["Settings", Settings, "/settings"],
];
const panel =
  "rounded-2xl border border-violet-100 bg-white p-6 shadow-sm md:p-8";

export default function InvoiceUpload() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [inputKey, setInputKey] = useState(0);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return setError("Please select an Excel or CSV file.");

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);
      setError("");
      setResult(null);
      const response = await fetch(API_URL, { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Invoice upload failed");
      setResult(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const resetUpload = () => {
    setFile(null);
    setResult(null);
    setError("");
    setInputKey((k) => k + 1); // lets the same file be picked again
  };

  const percent = (n) => (result?.totalRows ? (n / result.totalRows) * 100 : 0);

  return (
    <div className="flex min-h-screen bg-violet-50/50 text-slate-900">
      <aside className="hidden w-64 shrink-0 flex-col bg-gradient-to-b from-violet-800 via-violet-950 to-purple-700 p-4 text-white lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-300 to-violet-500 text-2xl font-black">
            M
          </span>
          <div>
            <p className="text-xl font-bold">MifyBooks</p>
            <p className="text-xs text-violet-200">Business Management</p>
          </div>
        </div>
        <nav className="space-y-1">
          {NAV.map(([label, Icon, href]) => (
            <a
              key={label}
              href={href}
              className={`flex items-center gap-4 rounded-xl px-5 py-3.5 text-sm font-medium ${label === "Invoices" ? "bg-violet-600 shadow-lg" : "hover:bg-white/10"}`}
            >
              <Icon size={21} /> {label}
            </a>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-white/10 p-6 text-center">
          <FileSpreadsheet size={56} className="mx-auto mb-3" />
          <p className="font-semibold">Import invoices in bulk</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 md:p-8">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="rounded-2xl bg-violet-100 p-4 text-violet-700">
              <FileSpreadsheet size={30} />
            </span>
            <div>
              <h1 className="text-4xl font-bold text-indigo-950">
                Import Invoices
              </h1>
              <p className="text-slate-500">
                Upload an Excel or CSV file to add many invoices at once.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded-xl bg-white p-3 shadow-sm">
              <Bell size={22} />
            </span>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-700 font-bold text-white">
              MH
            </span>
            <ChevronDown size={18} />
          </div>
        </header>

        <form onSubmit={handleUpload} className={panel}>
          <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/60 px-5 py-14 text-center transition focus-within:border-violet-700 hover:border-violet-600 hover:bg-violet-50">
            <span className="rounded-2xl bg-violet-100 p-5 text-violet-700">
              <UploadCloud size={42} />
            </span>
            <span className="mt-4 text-lg font-semibold text-indigo-950">
              Click to select your file
            </span>
            <span className="mt-1 text-sm text-slate-500">
              Excel (.xlsx) or CSV files
            </span>
            <input
              key={inputKey}
              type="file"
              accept=".xlsx,.csv"
              className="sr-only"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setResult(null);
                setError("");
              }}
            />
          </label>

          {file && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-violet-100 bg-violet-50 p-4">
              <div className="flex items-center gap-3">
                <FileText className="text-violet-700" />
                <div>
                  <p className="text-sm font-semibold">{file.name}</p>
                  <p className="text-xs text-slate-500">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetUpload}
                disabled={loading}
                className="text-sm font-semibold text-red-600"
              >
                Remove
              </button>
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={loading || !file}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-800 px-7 py-4 font-semibold text-white shadow-lg shadow-violet-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={19} className="animate-spin" />
              ) : (
                <UploadCloud size={19} />
              )}
              {loading ? "Importing invoices..." : "Import Invoices"}
            </button>
          </div>
        </form>

        {result && (
          <>
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              <SummaryCard
                title="Total Rows"
                value={result.totalRows}
                Icon={Rows3}
                card="from-violet-600 to-violet-900 text-white"
                badge="bg-white/20"
              />
              <SummaryCard
                title="Successful"
                value={result.successCount}
                Icon={CheckCircle2}
                card="from-white to-green-50"
                badge="bg-green-100 text-green-600"
              />
              <SummaryCard
                title="Failed"
                value={result.failedCount}
                Icon={XCircle}
                card="from-white to-red-50"
                badge="bg-red-100 text-red-600"
              />
            </div>

            <div className="mt-6">
              <p className="mb-2 text-right text-sm text-slate-500">
                {Math.round(percent(result.successCount))}% successful
              </p>
              <div className="flex h-3 overflow-hidden rounded-full bg-violet-100">
                <div
                  className="bg-green-500"
                  style={{ width: `${percent(result.successCount)}%` }}
                />
                <div
                  className="bg-red-500"
                  style={{ width: `${percent(result.failedCount)}%` }}
                />
              </div>
            </div>

            {result.success?.length > 0 && (
              <ResultTable
                title="Successful invoices"
                heads={["Row", "Invoice No.", "Invoice ID", "Status"]}
                rows={result.success.map((i) => [
                  i.row,
                  i.invoiceNumber,
                  i.invoiceId,
                  <span
                    key="s"
                    className="rounded-full bg-green-100 px-3 py-1 font-semibold text-green-700"
                  >
                    Success
                  </span>,
                ])}
              />
            )}
            {result.failed?.length > 0 && (
              <ResultTable
                title="Failed invoices"
                heads={["Row", "Invoice No.", "Error"]}
                rows={result.failed.map((i) => [
                  i.row,
                  i.invoiceNumber || "-",
                  <span key="e" className="text-red-600">
                    {i.error}
                  </span>,
                ])}
              />
            )}

            <div className="mt-6 flex gap-3 text-sm font-semibold">
              <button
                onClick={resetUpload}
                className="rounded-xl border border-violet-200 bg-white px-5 py-3 text-violet-700"
              >
                Upload Another File
              </button>
              <a
                href="/invoices"
                className="rounded-xl bg-violet-700 px-5 py-3 text-white"
              >
                View Invoices
              </a>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function SummaryCard({ title, value, Icon, card, badge }) {
  return (
    <div
      className={`flex items-center gap-4 rounded-2xl border border-violet-100 bg-gradient-to-br p-6 shadow-sm ${card}`}
    >
      <span className={`rounded-2xl p-4 ${badge}`}>
        <Icon size={30} />
      </span>
      <div>
        <p className="text-sm">{title}</p>
        <p className="text-3xl font-bold">{value}</p>
      </div>
    </div>
  );
}

function ResultTable({ title, heads, rows }) {
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-lg font-bold text-indigo-950">{title}</h2>
      <div className="overflow-x-auto rounded-2xl border border-violet-100 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-violet-100/70 text-indigo-950">
            <tr>
              {heads.map((h) => (
                <th key={h} className="p-4">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((cells, r) => (
              <tr key={r} className="border-t border-violet-50">
                {cells.map((c, n) => (
                  <td key={n} className="p-4">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
