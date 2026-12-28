"use client";

import { useState } from "react";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  Loader2,
  FileText,
} from "lucide-react";

export default function InvoiceUpload() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select an Excel or CSV file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const response = await fetch(
        "http://localhost:5000/api/invoices/import",
        {
          method: "POST",
          body: formData,
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invoice upload failed");
      }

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
  };

  const successPercentage = result?.totalRows
    ? (result.successCount / result.totalRows) * 100
    : 0;

  const failedPercentage = result?.totalRows
    ? (result.failedCount / result.totalRows) * 100
    : 0;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 md:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-3 text-white">
              <FileSpreadsheet size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Invoice Management
              </h1>
              <p className="text-sm text-slate-500">
                Bulk invoice import system
              </p>
            </div>
          </div>
        </div>

        {/* Upload Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <h2 className="text-lg font-semibold text-slate-900">
            Import Invoices
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Upload your Excel or CSV file to import multiple invoices.
          </p>

          <form onSubmit={handleUpload}>
            <label className="mt-7 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center transition hover:border-blue-500 hover:bg-blue-50">
              <UploadCloud size={42} className="text-blue-600" />

              <span className="mt-4 font-semibold text-slate-800">
                Click to select your file
              </span>

              <span className="mt-2 text-sm text-slate-500">
                Excel (.xlsx) or CSV files
              </span>

              <input
                type="file"
                accept=".xlsx,.csv"
                className="hidden"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setResult(null);
                  setError("");
                }}
              />
            </label>

            {file && (
              <div className="mt-4 flex items-center justify-between rounded-lg border border-blue-100 bg-blue-50 p-4">
                <div className="flex items-center gap-3">
                  <FileText className="text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {file.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetUpload}
                  className="text-sm text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            {error && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !file}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Importing invoices...
                </>
              ) : (
                <>
                  <UploadCloud size={19} />
                  Import Invoices
                </>
              )}
            </button>
          </form>
        </section>

        {/* Import Results */}
        {result && (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
            <h2 className="text-xl font-bold text-slate-900">Import Summary</h2>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SummaryCard
                title="Total Rows"
                value={result.totalRows}
                color="slate"
              />

              <SummaryCard
                title="Successful"
                value={result.successCount}
                color="green"
              />

              <SummaryCard
                title="Failed"
                value={result.failedCount}
                color="red"
              />
            </div>

            {/* Progress */}
            <div className="mt-7">
              <div className="mb-2 flex justify-between text-sm">
                <span className="font-medium text-slate-700">
                  Import progress
                </span>
                <span className="text-slate-500">
                  {Math.round(successPercentage)}% successful
                </span>
              </div>

              <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="bg-green-500"
                  style={{ width: `${successPercentage}%` }}
                />
                <div
                  className="bg-red-500"
                  style={{ width: `${failedPercentage}%` }}
                />
              </div>
            </div>

            {/* Successful invoices */}
            {result.success?.length > 0 && (
              <div className="mt-8">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-green-700">
                  <CheckCircle2 size={19} />
                  Successful Invoices
                </h3>

                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="p-3">Row</th>
                        <th className="p-3">Invoice Number</th>
                        <th className="p-3">Invoice ID</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {result.success.map((item, index) => (
                        <tr key={index} className="border-t">
                          <td className="p-3">{item.row}</td>
                          <td className="p-3 font-medium">
                            {item.invoiceNumber}
                          </td>
                          <td className="p-3">{item.invoiceId}</td>
                          <td className="p-3 text-green-700">Success</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Failed invoices */}
            {result.failed?.length > 0 && (
              <div className="mt-8">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-red-700">
                  <XCircle size={19} />
                  Failed Invoices
                </h3>

                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-red-50 text-red-700">
                      <tr>
                        <th className="p-3">Row</th>
                        <th className="p-3">Invoice Number</th>
                        <th className="p-3">Error</th>
                      </tr>
                    </thead>

                    <tbody>
                      {result.failed.map((item, index) => (
                        <tr key={index} className="border-t">
                          <td className="p-3">{item.row}</td>
                          <td className="p-3">{item.invoiceNumber || "-"}</td>
                          <td className="p-3 text-red-600">{item.error}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <button
              onClick={resetUpload}
              className="mt-7 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Upload Another File
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

function SummaryCard({ title, value, color }) {
  const styles = {
    slate: "bg-slate-100 text-slate-800",
    green: "bg-green-50 text-green-700",
    red: "bg-red-50 text-red-700",
  };

  return (
    <div className={`rounded-xl p-5 ${styles[color]}`}>
      <p className="text-sm">{title}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}
