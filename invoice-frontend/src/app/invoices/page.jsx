"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  X,
  Trash2,
  Loader2,
  RefreshCw,
  FileText,
  Search,
  Receipt,
  Package,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

const emptyItem = {
  description: "",
  quantity: 1,
  unitPrice: 0,
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    invoiceNumber: "",
    customerId: "",
    invoiceDate: new Date().toISOString().split("T")[0],
    taxAmount: 0,
    items: [{ ...emptyItem }],
  });

  // FETCH INVOICES
  const fetchInvoices = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/invoices`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch invoices");
      }

      setInvoices(data.invoices || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // FETCH CUSTOMERS
  const fetchCustomers = async () => {
    try {
      const response = await fetch(`${API_URL}/customers`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch customers");
      }

      setCustomers(data.customers || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchInvoices();
    fetchCustomers();
  }, []);

  // FORM INPUT CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ITEM INPUT CHANGE
  const handleItemChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    }));
  };

  // ADD ITEM
  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { ...emptyItem }],
    }));
  };

  // REMOVE ITEM
  const removeItem = (index) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  // CALCULATIONS
  const subtotal = form.items.reduce((total, item) => {
    return total + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
  }, 0);

  const tax = Number(form.taxAmount) || 0;
  const grandTotal = subtotal + tax;

  // RESET FORM
  const resetForm = () => {
    setForm({
      invoiceNumber: "",
      customerId: "",
      invoiceDate: new Date().toISOString().split("T")[0],
      taxAmount: 0,
      items: [{ ...emptyItem }],
    });
  };

  // CREATE INVOICE
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!form.invoiceNumber.trim()) {
      setError("Invoice number is required");
      return;
    }

    if (!form.customerId) {
      setError("Please select a customer");
      return;
    }

    if (
      form.items.some(
        (item) =>
          !item.description.trim() ||
          !Number.isInteger(Number(item.quantity)) ||
          Number(item.quantity) <= 0 ||
          !Number.isFinite(Number(item.unitPrice)) ||
          Number(item.unitPrice) < 0,
      )
    ) {
      setError("Please enter valid details for every invoice item");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        invoiceNumber: form.invoiceNumber.trim(),
        customerId: Number(form.customerId),
        invoiceDate: form.invoiceDate,
        taxAmount: Number(form.taxAmount),
        items: form.items.map((item) => ({
          description: item.description.trim(),
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
        })),
      };

      const response = await fetch(`${API_URL}/invoices`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create invoice");
      }

      setMessage(data.message || "Invoice created successfully");
      setShowModal(false);
      resetForm();

      await fetchInvoices();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // SEARCH
  const filteredInvoices = invoices.filter((invoice) => {
    const query = search.toLowerCase();

    return (
      invoice.invoiceNumber?.toLowerCase().includes(query) ||
      invoice.Customer?.name?.toLowerCase().includes(query)
    );
  });

  const formatMoney = (value) =>
    Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-3 text-white">
              <Receipt size={26} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Invoice Management
              </h1>
              <p className="text-sm text-slate-500">
                Manage invoices and invoice items
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={fetchInvoices}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setMessage("");
                setShowModal(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={19} />
              Add Invoice
            </button>
          </div>
        </div>

        {/* NOTIFICATIONS */}
        {message && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && !showModal && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* SUMMARY */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Invoices</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {invoices.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Invoice Value</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {formatMoney(
                invoices.reduce(
                  (sum, invoice) => sum + Number(invoice.totalAmount || 0),
                  0,
                ),
              )}
            </p>
          </div>
        </div>

        {/* INVOICE TABLE */}
        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">All Invoices</h2>
              <p className="mt-1 text-sm text-slate-500">
                View your invoice records
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg border px-3">
              <Search size={17} className="text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice..."
                className="w-48 py-2.5 text-sm outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-4">Invoice Number</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Invoice Date</th>
                  <th className="p-4">Items</th>
                  <th className="p-4">Subtotal</th>
                  <th className="p-4">Tax</th>
                  <th className="p-4">Total</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="p-10 text-center">
                      <Loader2 className="mx-auto animate-spin text-blue-600" />
                      <p className="mt-2 text-slate-500">Loading invoices...</p>
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-10 text-center text-slate-500">
                      No invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="border-t border-slate-100 hover:bg-slate-50"
                    >
                      <td className="p-4 font-semibold text-blue-700">
                        {invoice.invoiceNumber}
                      </td>

                      <td className="p-4">
                        <p className="font-medium text-slate-800">
                          {invoice.Customer?.name || "Unknown"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {invoice.Customer?.email || ""}
                        </p>
                      </td>

                      <td className="p-4 text-slate-600">
                        {invoice.invoiceDate
                          ? new Date(invoice.invoiceDate).toLocaleDateString()
                          : "-"}
                      </td>

                      <td className="p-4">
                        {invoice.InvoiceItems?.length || 0}
                      </td>

                      <td className="p-4">{formatMoney(invoice.subtotal)}</td>

                      <td className="p-4">{formatMoney(invoice.taxAmount)}</td>

                      <td className="p-4 font-semibold text-slate-900">
                        {formatMoney(invoice.totalAmount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ADD INVOICE MODAL */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowModal(false);
              setError("");
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            {/* MODAL HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Create New Invoice
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter invoice details and add products or services.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowModal(false);
                  setError("");
                }}
                disabled={saving}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              {error && (
                <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* INVOICE DETAILS */}
              <div className="grid gap-5 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Invoice Number *
                  </label>
                  <input
                    name="invoiceNumber"
                    value={form.invoiceNumber}
                    onChange={handleChange}
                    placeholder="INV-001"
                    required
                    className="w-full rounded-lg border px-3 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Customer *
                  </label>
                  <select
                    name="customerId"
                    value={form.customerId}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Select customer</option>

                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} (#{customer.id})
                      </option>
                    ))}
                  </select>

                  {customers.length === 0 && (
                    <p className="mt-1 text-xs text-red-500">
                      No customers found. Create a customer first.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Invoice Date *
                  </label>
                  <input
                    type="date"
                    name="invoiceDate"
                    value={form.invoiceDate}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border px-3 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* ITEMS */}
              <div className="mt-8">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                      <Package size={19} className="text-blue-600" />
                      Invoice Items
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Add products or services to this invoice.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addItem}
                    className="flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
                  >
                    <Plus size={16} />
                    Add Item
                  </button>
                </div>

                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="p-3">Description</th>
                        <th className="w-24 p-3">Quantity</th>
                        <th className="w-36 p-3">Unit Price</th>
                        <th className="w-36 p-3">Line Total</th>
                        <th className="w-14 p-3"></th>
                      </tr>
                    </thead>

                    <tbody>
                      {form.items.map((item, index) => {
                        const lineTotal =
                          (Number(item.quantity) || 0) *
                          (Number(item.unitPrice) || 0);

                        return (
                          <tr key={index} className="border-t">
                            <td className="p-3">
                              <input
                                value={item.description}
                                onChange={(e) =>
                                  handleItemChange(
                                    index,
                                    "description",
                                    e.target.value,
                                  )
                                }
                                placeholder="Product or service"
                                required
                                className="w-full rounded-md border px-3 py-2 outline-none focus:border-blue-500"
                              />
                            </td>

                            <td className="p-3">
                              <input
                                type="number"
                                min="1"
                                step="1"
                                value={item.quantity}
                                onChange={(e) =>
                                  handleItemChange(
                                    index,
                                    "quantity",
                                    e.target.value,
                                  )
                                }
                                required
                                className="w-full rounded-md border px-2 py-2 outline-none focus:border-blue-500"
                              />
                            </td>

                            <td className="p-3">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.unitPrice}
                                onChange={(e) =>
                                  handleItemChange(
                                    index,
                                    "unitPrice",
                                    e.target.value,
                                  )
                                }
                                required
                                className="w-full rounded-md border px-2 py-2 outline-none focus:border-blue-500"
                              />
                            </td>

                            <td className="p-3 font-medium text-slate-800">
                              {formatMoney(lineTotal)}
                            </td>

                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() => removeItem(index)}
                                disabled={form.items.length === 1}
                                className="rounded-md p-2 text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                                title="Remove item"
                              >
                                <Trash2 size={17} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* TAX AND TOTAL */}
              <div className="mt-7 flex flex-col items-end">
                <div className="w-full space-y-3 md:w-80">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Subtotal</span>
                    <span className="font-semibold">
                      {formatMoney(subtotal)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 text-sm">
                    <label htmlFor="taxAmount" className="text-slate-500">
                      Tax amount
                    </label>

                    <input
                      id="taxAmount"
                      name="taxAmount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.taxAmount}
                      onChange={handleChange}
                      className="w-36 rounded-md border px-3 py-2 text-right outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex items-center justify-between border-t pt-4">
                    <span className="font-bold text-slate-900">
                      Grand Total
                    </span>
                    <span className="text-xl font-bold text-blue-700">
                      {formatMoney(grandTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* FOOTER */}
              <div className="mt-8 flex justify-end gap-3 border-t pt-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setShowModal(false);
                    setError("");
                  }}
                  className="rounded-lg border px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || customers.length === 0}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      Create Invoice
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
