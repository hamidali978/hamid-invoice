"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  Mail,
  MailX,
  UserPlus,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Sidebar from "../components/Sidebar";

const API_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/customers`;
const PAGE_SIZE = 5;
const TABS = [
  ["all", "All Clients"],
  ["email", "With Email"],
  ["noEmail", "No Email"],
];

const box =
  "flex items-center gap-2 rounded-xl border border-violet-100 bg-white px-4";

export default function Page() {
  const [customers, setCustomers] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(null);
  const searchRef = useRef(null);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch(API_URL);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to fetch customers");
      setCustomers(data.customers || []);
      setNow(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openModal = (customer) => {
    setEditingId(customer?.id ?? null);
    setName(customer?.name || "");
    setEmail(customer?.email || "");
    setMessage("");
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Customer name is required");

    try {
      setSaving(true);
      setError("");
      const isEditing = editingId !== null;
      const res = await fetch(isEditing ? `${API_URL}/${editingId}` : API_URL, {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Operation failed");
      setMessage(data.message);
      setShowModal(false);
      await fetchCustomers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this customer?"))
      return;
    try {
      setError("");
      setMessage("");
      const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to delete customer");
      setMessage(data.message);
      await fetchCustomers();
    } catch (err) {
      setError(err.message);
    }
  };

  const groups = {
    all: customers,
    email: customers.filter((c) => c.email),
    noEmail: customers.filter((c) => !c.email),
  };
  const newThisMonth = now
    ? customers.filter((c) => {
        const d = new Date(c.createdAt || 0);
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      }).length
    : 0;

  const q = search.toLowerCase();
  const filtered = groups[tab].filter(
    (c) =>
      c.name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      String(c.id).includes(q),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);
  const pageList = [...Array(pages)]
    .map((_, i) => i + 1)
    .filter((p) => p === 1 || p === pages || Math.abs(p - current) <= 1);

  const cards = [
    [
      "With Email",
      groups.email.length,
      Mail,
      "bg-green-100 text-green-600",
      "to-green-50",
    ],
    [
      "Without Email",
      groups.noEmail.length,
      MailX,
      "bg-orange-100 text-orange-600",
      "to-orange-50",
    ],
    [
      "New This Month",
      newThisMonth,
      UserPlus,
      "bg-violet-100 text-violet-700",
      "to-violet-50",
    ],
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#fbfaff] text-slate-900 lg:flex-row">
      <Sidebar />

      <main className="min-w-0 flex-1 p-4 md:p-8">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <span className="rounded-2xl bg-violet-100 p-3 text-violet-700 sm:p-4">
              <Users size={30} />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-indigo-950 sm:text-4xl">
                Clients
              </h1>
              <p className="text-slate-500">
                Create and manage all your clients in one place.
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

        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
          <div className="flex min-w-0 flex-col items-start gap-3 rounded-2xl bg-gradient-to-br from-violet-600 to-violet-900 text-white shadow-lg p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-6">
            <span className="rounded-2xl bg-white/20 p-3 sm:p-4">
              <Users size={30} />
            </span>
            <div>
              <p className="text-sm">Total Clients</p>
              <p className="text-4xl font-bold">{customers.length}</p>
            </div>
          </div>
          {cards.map(([label, value, Icon, color, tint]) => (
            <div
              key={label}
              className={`flex min-w-0 flex-col items-start gap-3 rounded-2xl border border-violet-100 bg-gradient-to-br from-white ${tint} shadow-sm p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-6`}
            >
              <span className={`rounded-2xl p-3 sm:p-4 ${color}`}>
                <Icon size={30} />
              </span>
              <div>
                <p className="text-sm text-indigo-950">{label}</p>
                <p className="text-3xl font-bold">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 pb-3">
          <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-3">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                onClick={() => {
                  setTab(key);
                  setPage(1);
                }}
                className={`rounded-xl px-1 py-3 text-xs font-semibold sm:px-6 sm:text-sm ${tab === key ? "bg-violet-700 text-white shadow-lg" : "hover:bg-violet-100"}`}
              >
                {label} ({groups[key].length})
              </button>
            ))}
          </div>
          <button
            onClick={() => openModal()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-800 sm:w-auto px-7 py-4 font-semibold text-white shadow-lg shadow-violet-300"
          >
            <Plus size={20} /> Add Client
          </button>
        </div>

        <label className={`${box} mb-5 max-w-xl`}>
          <Search size={19} className="shrink-0" />
          <input
            ref={searchRef}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email or ID (Ctrl + K)"
            className="w-full min-w-0 py-3 text-base outline-none sm:text-sm"
          />
        </label>

        <div className="overflow-x-auto rounded-2xl border border-violet-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm max-md:block xl:min-w-[700px]">
            <thead className="bg-violet-100/70 text-indigo-950 max-md:hidden">
              <tr>
                {["ID", "Client", "Email", "Created", "Actions"].map((h) => (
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
                    colSpan="5"
                    className="p-10 text-center text-slate-500 max-md:block"
                  >
                    {loading ? (
                      <Loader2 className="mx-auto animate-spin text-violet-700" />
                    ) : (
                      "No clients found."
                    )}
                  </td>
                </tr>
              ) : (
                rows.map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-violet-50 hover:bg-violet-50/50 max-md:flex max-md:flex-wrap max-md:items-center max-md:p-2"
                  >
                    <td className="font-bold text-violet-700 max-md:p-2 md:p-2 xl:p-4">
                      #{c.id}
                    </td>
                    <td className="max-md:min-w-0 max-md:flex-1 max-md:p-2 md:p-2 xl:p-4">
                      <span className="flex items-center gap-3 break-words font-medium">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 font-bold text-violet-700">
                          {c.name?.[0]?.toUpperCase()}
                        </span>
                        <span className="min-w-0 break-words">{c.name}</span>
                      </span>
                    </td>
                    <td
                      data-label="Email"
                      className="break-all text-slate-600 max-md:w-full max-md:p-2 md:p-2 xl:p-4 max-md:before:block max-md:before:text-xs max-md:before:text-slate-500 max-md:before:content-[attr(data-label)]"
                    >
                      {c.email || "-"}
                    </td>
                    <td
                      data-label="Created"
                      className="max-md:flex-1 max-md:p-2 md:p-2 xl:p-4 max-md:before:block max-md:before:text-xs max-md:before:text-slate-500 max-md:before:content-[attr(data-label)]"
                    >
                      {c.createdAt
                        ? new Date(c.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "2-digit",
                            year: "numeric",
                          })
                        : "-"}
                    </td>
                    <td className="max-md:p-2 md:p-2 xl:p-4">
                      <span className="flex gap-5 md:gap-3 xl:gap-5">
                        <button
                          title="Edit client"
                          onClick={() => openModal(c)}
                          className="text-violet-700"
                        >
                          <Pencil size={19} />
                        </button>
                        <button
                          title="Delete client"
                          onClick={() => handleDelete(c.id)}
                          className="text-red-500"
                        >
                          <Trash2 size={19} />
                        </button>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-slate-500">
            Showing {filtered.length ? start + 1 : 0} – {start + rows.length} of{" "}
            {filtered.length} clients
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

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/60 p-3 sm:p-4"
          onMouseDown={(e) => e.target === e.currentTarget && closeModal()}
        >
          <form
            onSubmit={handleSubmit}
            className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-indigo-950">
                {editingId !== null ? "Update Client" : "Create New Client"}
              </h2>
              <button type="button" aria-label="Close" onClick={closeModal}>
                <X />
              </button>
            </div>
            {error && (
              <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="block text-sm font-medium">
              Client Name *
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter client name"
                className={`${box} mt-1 w-full py-3 text-base outline-none focus:border-violet-500 sm:text-sm`}
              />
            </label>
            <label className="block text-sm font-medium">
              Email Address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                className={`${box} mt-1 w-full py-3 text-base outline-none focus:border-violet-500 sm:text-sm`}
              />
            </label>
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
                disabled={saving}
                className="rounded-lg bg-violet-700 px-6 py-3 text-white disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Client"
                    : "Create Client"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
// "use client";

// import { Fragment, useEffect, useRef, useState } from "react";
// import {
//   Users,
//   Plus,
//   Search,
//   Pencil,
//   Trash2,
//   X,
//   Loader2,
//   Mail,
//   MailX,
//   UserPlus,
//   Home,
//   FileText,
//   Package,
//   CreditCard,
//   BarChart3,
//   Settings,
//   Bell,
//   ChevronDown,
//   ChevronLeft,
//   ChevronRight,
// } from "lucide-react";

// const API_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/customers`;
// const PAGE_SIZE = 5;
// const NAV = [
//   ["Invoices", FileText, "/invoices"],
//   ["Clients", Users, "/customers"],
//   ["Products", Package, "/products"],
//   ["Payments", CreditCard, "/payments"],
//   ["Reports", BarChart3, "/reports"],
//   ["Import", Home, "/import"],
//   ["Settings", Settings, "/settings"],
// ];
// const TABS = [
//   ["all", "All Clients"],
//   ["email", "With Email"],
//   ["noEmail", "No Email"],
// ];

// const box =
//   "flex items-center gap-2 rounded-xl border border-violet-100 bg-white px-4";

// export default function Page() {
//   const [customers, setCustomers] = useState([]);
//   const [name, setName] = useState("");
//   const [email, setEmail] = useState("");
//   const [search, setSearch] = useState("");
//   const [tab, setTab] = useState("all");
//   const [page, setPage] = useState(1);
//   const [showModal, setShowModal] = useState(false);
//   const [editingId, setEditingId] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [saving, setSaving] = useState(false);
//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");
//   const [now, setNow] = useState(null);
//   const searchRef = useRef(null);

//   const fetchCustomers = async () => {
//     try {
//       setLoading(true);
//       setError("");
//       const res = await fetch(API_URL);
//       const data = await res.json();
//       if (!res.ok) throw new Error(data.message || "Failed to fetch customers");
//       setCustomers(data.customers || []);
//       setNow(new Date());
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchCustomers();
//     const onKey = (e) => {
//       if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
//         e.preventDefault();
//         searchRef.current?.focus();
//       }
//     };
//     window.addEventListener("keydown", onKey);
//     return () => window.removeEventListener("keydown", onKey);
//   }, []);

//   const openModal = (customer) => {
//     setEditingId(customer?.id ?? null);
//     setName(customer?.name || "");
//     setEmail(customer?.email || "");
//     setMessage("");
//     setError("");
//     setShowModal(true);
//   };

//   const closeModal = () => {
//     if (saving) return;
//     setShowModal(false);
//     setError("");
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     if (!name.trim()) return setError("Customer name is required");

//     try {
//       setSaving(true);
//       setError("");
//       const isEditing = editingId !== null;
//       const res = await fetch(isEditing ? `${API_URL}/${editingId}` : API_URL, {
//         method: isEditing ? "PUT" : "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ name: name.trim(), email: email.trim() }),
//       });
//       const data = await res.json();
//       if (!res.ok) throw new Error(data.message || "Operation failed");
//       setMessage(data.message);
//       setShowModal(false);
//       await fetchCustomers();
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleDelete = async (id) => {
//     if (!window.confirm("Are you sure you want to delete this customer?"))
//       return;
//     try {
//       setError("");
//       setMessage("");
//       const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
//       const data = await res.json();
//       if (!res.ok) throw new Error(data.message || "Failed to delete customer");
//       setMessage(data.message);
//       await fetchCustomers();
//     } catch (err) {
//       setError(err.message);
//     }
//   };

//   const groups = {
//     all: customers,
//     email: customers.filter((c) => c.email),
//     noEmail: customers.filter((c) => !c.email),
//   };
//   const newThisMonth = now
//     ? customers.filter((c) => {
//         const d = new Date(c.createdAt || 0);
//         return (
//           d.getMonth() === now.getMonth() &&
//           d.getFullYear() === now.getFullYear()
//         );
//       }).length
//     : 0;

//   const q = search.toLowerCase();
//   const filtered = groups[tab].filter(
//     (c) =>
//       c.name?.toLowerCase().includes(q) ||
//       c.email?.toLowerCase().includes(q) ||
//       String(c.id).includes(q),
//   );
//   const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
//   const current = Math.min(page, pages);
//   const start = (current - 1) * PAGE_SIZE;
//   const rows = filtered.slice(start, start + PAGE_SIZE);
//   const pageList = [...Array(pages)]
//     .map((_, i) => i + 1)
//     .filter((p) => p === 1 || p === pages || Math.abs(p - current) <= 1);

//   const cards = [
//     [
//       "With Email",
//       groups.email.length,
//       Mail,
//       "bg-green-100 text-green-600",
//       "to-green-50",
//     ],
//     [
//       "Without Email",
//       groups.noEmail.length,
//       MailX,
//       "bg-orange-100 text-orange-600",
//       "to-orange-50",
//     ],
//     [
//       "New This Month",
//       newThisMonth,
//       UserPlus,
//       "bg-violet-100 text-violet-700",
//       "to-violet-50",
//     ],
//   ];

//   return (
//     <div className="flex min-h-screen bg-violet-50/50 text-slate-900">
//       <aside className="hidden w-64 shrink-0 flex-col bg-gradient-to-b from-violet-800 via-violet-950 to-purple-700 p-4 text-white lg:flex">
//         <div className="mb-8 flex items-center gap-3 px-2">
//           <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-300 to-violet-500 text-2xl font-black">
//             M
//           </span>
//           <div>
//             <p className="text-xl font-bold">MifyBooks</p>
//             <p className="text-xs text-violet-200">Business Management</p>
//           </div>
//         </div>
//         <nav className="space-y-1">
//           {NAV.map(([label, Icon, href]) => (
//             <a
//               key={label}
//               href={href}
//               className={`flex items-center gap-4 rounded-xl px-5 py-3.5 text-sm font-medium ${label === "Clients" ? "bg-violet-600 shadow-lg" : "hover:bg-white/10"}`}
//             >
//               <Icon size={21} /> {label}
//             </a>
//           ))}
//         </nav>
//         <div className="mt-auto rounded-2xl bg-white/10 p-6 text-center">
//           <Users size={56} className="mx-auto mb-3" />
//           <p className="font-semibold">Add & manage clients easily</p>
//         </div>
//       </aside>

//       <main className="min-w-0 flex-1 p-4 md:p-8">
//         <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
//           <div className="flex items-center gap-4">
//             <span className="rounded-2xl bg-violet-100 p-4 text-violet-700">
//               <Users size={30} />
//             </span>
//             <div>
//               <h1 className="text-4xl font-bold text-indigo-950">Clients</h1>
//               <p className="text-slate-500">
//                 Create and manage all your clients in one place.
//               </p>
//             </div>
//           </div>
//           <div className="flex items-center gap-4">
//             <span className="rounded-xl bg-white p-3 shadow-sm">
//               <Bell size={22} />
//             </span>
//             <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-700 font-bold text-white">
//               MH
//             </span>
//             <ChevronDown size={18} />
//           </div>
//         </header>

//         {message && (
//           <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
//             {message}
//           </p>
//         )}
//         {error && !showModal && (
//           <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
//             {error}
//           </p>
//         )}

//         <div className="mb-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
//           <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-violet-600 to-violet-900 p-6 text-white shadow-lg">
//             <span className="rounded-2xl bg-white/20 p-4">
//               <Users size={30} />
//             </span>
//             <div>
//               <p className="text-sm">Total Clients</p>
//               <p className="text-4xl font-bold">{customers.length}</p>
//             </div>
//           </div>
//           {cards.map(([label, value, Icon, color, tint]) => (
//             <div
//               key={label}
//               className={`flex items-center gap-4 rounded-2xl border border-violet-100 bg-gradient-to-br from-white ${tint} p-6 shadow-sm`}
//             >
//               <span className={`rounded-2xl p-4 ${color}`}>
//                 <Icon size={30} />
//               </span>
//               <div>
//                 <p className="text-sm text-indigo-950">{label}</p>
//                 <p className="text-3xl font-bold">{value}</p>
//               </div>
//             </div>
//           ))}
//         </div>

//         <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 pb-3">
//           <div className="flex flex-wrap gap-3">
//             {TABS.map(([key, label]) => (
//               <button
//                 key={key}
//                 onClick={() => {
//                   setTab(key);
//                   setPage(1);
//                 }}
//                 className={`rounded-xl px-6 py-3 text-sm font-semibold ${tab === key ? "bg-violet-700 text-white shadow-lg" : "hover:bg-violet-100"}`}
//               >
//                 {label} ({groups[key].length})
//               </button>
//             ))}
//           </div>
//           <button
//             onClick={() => openModal()}
//             className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-800 px-7 py-4 font-semibold text-white shadow-lg shadow-violet-300"
//           >
//             <Plus size={20} /> Add Client
//           </button>
//         </div>

//         <label className={`${box} mb-5 max-w-xl`}>
//           <Search size={19} />
//           <input
//             ref={searchRef}
//             value={search}
//             onChange={(e) => {
//               setSearch(e.target.value);
//               setPage(1);
//             }}
//             placeholder="Search by name, email or ID (Ctrl + K)"
//             className="w-full py-3 text-sm outline-none"
//           />
//         </label>

//         <div className="overflow-x-auto rounded-2xl border border-violet-100 bg-white shadow-sm">
//           <table className="w-full min-w-[700px] text-left text-sm">
//             <thead className="bg-violet-100/70 text-indigo-950">
//               <tr>
//                 {["ID", "Client", "Email", "Created", "Actions"].map((h) => (
//                   <th key={h} className="p-4">
//                     {h}
//                   </th>
//                 ))}
//               </tr>
//             </thead>
//             <tbody>
//               {loading || !rows.length ? (
//                 <tr>
//                   <td colSpan="5" className="p-10 text-center text-slate-500">
//                     {loading ? (
//                       <Loader2 className="mx-auto animate-spin text-violet-700" />
//                     ) : (
//                       "No clients found."
//                     )}
//                   </td>
//                 </tr>
//               ) : (
//                 rows.map((c) => (
//                   <tr
//                     key={c.id}
//                     className="border-t border-violet-50 hover:bg-violet-50/50"
//                   >
//                     <td className="p-4 font-bold text-violet-700">#{c.id}</td>
//                     <td className="p-4">
//                       <span className="flex items-center gap-3 font-medium">
//                         <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-100 font-bold text-violet-700">
//                           {c.name?.[0]?.toUpperCase()}
//                         </span>
//                         {c.name}
//                       </span>
//                     </td>
//                     <td className="p-4 text-slate-600">{c.email || "-"}</td>
//                     <td className="p-4">
//                       {c.createdAt
//                         ? new Date(c.createdAt).toLocaleDateString("en-US", {
//                             month: "short",
//                             day: "2-digit",
//                             year: "numeric",
//                           })
//                         : "-"}
//                     </td>
//                     <td className="p-4">
//                       <span className="flex gap-5">
//                         <button
//                           title="Edit client"
//                           onClick={() => openModal(c)}
//                           className="text-violet-700"
//                         >
//                           <Pencil size={19} />
//                         </button>
//                         <button
//                           title="Delete client"
//                           onClick={() => handleDelete(c.id)}
//                           className="text-red-500"
//                         >
//                           <Trash2 size={19} />
//                         </button>
//                       </span>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>

//         <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
//           <p className="text-slate-500">
//             Showing {filtered.length ? start + 1 : 0} – {start + rows.length} of{" "}
//             {filtered.length} clients
//           </p>
//           <div className="flex items-center gap-2">
//             <button
//               aria-label="Previous page"
//               disabled={current === 1}
//               onClick={() => setPage(current - 1)}
//               className="rounded-lg bg-white p-3 shadow-sm disabled:opacity-40"
//             >
//               <ChevronLeft size={17} />
//             </button>
//             {pageList.map((p, i) => (
//               <Fragment key={p}>
//                 {p - pageList[i - 1] > 1 && <span>…</span>}
//                 <button
//                   onClick={() => setPage(p)}
//                   className={`h-11 w-11 rounded-lg font-semibold ${p === current ? "bg-violet-700 text-white" : "hover:bg-violet-100"}`}
//                 >
//                   {p}
//                 </button>
//               </Fragment>
//             ))}
//             <button
//               aria-label="Next page"
//               disabled={current === pages}
//               onClick={() => setPage(current + 1)}
//               className="rounded-lg bg-white p-3 shadow-sm disabled:opacity-40"
//             >
//               <ChevronRight size={17} />
//             </button>
//           </div>
//         </div>
//       </main>

//       {showModal && (
//         <div
//           className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/60 p-4"
//           onMouseDown={(e) => e.target === e.currentTarget && closeModal()}
//         >
//           <form
//             onSubmit={handleSubmit}
//             className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
//           >
//             <div className="flex items-center justify-between">
//               <h2 className="text-xl font-bold text-indigo-950">
//                 {editingId !== null ? "Update Client" : "Create New Client"}
//               </h2>
//               <button type="button" aria-label="Close" onClick={closeModal}>
//                 <X />
//               </button>
//             </div>
//             {error && (
//               <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
//                 {error}
//               </p>
//             )}
//             <label className="block text-sm font-medium">
//               Client Name *
//               <input
//                 value={name}
//                 onChange={(e) => setName(e.target.value)}
//                 placeholder="Enter client name"
//                 className={`${box} mt-1 w-full py-3 outline-none focus:border-violet-500`}
//               />
//             </label>
//             <label className="block text-sm font-medium">
//               Email Address
//               <input
//                 type="email"
//                 value={email}
//                 onChange={(e) => setEmail(e.target.value)}
//                 placeholder="Enter email address"
//                 className={`${box} mt-1 w-full py-3 outline-none focus:border-violet-500`}
//               />
//             </label>
//             <div className="flex justify-end gap-3 border-t pt-4 text-sm font-semibold">
//               <button
//                 type="button"
//                 onClick={closeModal}
//                 disabled={saving}
//                 className="rounded-lg border px-5 py-3"
//               >
//                 Cancel
//               </button>
//               <button
//                 type="submit"
//                 disabled={saving}
//                 className="rounded-lg bg-violet-700 px-6 py-3 text-white disabled:opacity-50"
//               >
//                 {saving
//                   ? "Saving..."
//                   : editingId !== null
//                     ? "Update Client"
//                     : "Create Client"}
//               </button>
//             </div>
//           </form>
//         </div>
//       )}
//     </div>
//   );
// }

// // "use client";

// // import { useEffect, useState } from "react";
// // import {
// //   Users,
// //   Plus,
// //   Search,
// //   Pencil,
// //   Trash2,
// //   X,
// //   RefreshCw,
// //   Loader2,
// //   Mail,
// //   User,
// // } from "lucide-react";

// // const API_URL = "http://localhost:5000/api/customers";

// // export default function CustomersPage() {
// //   const [customers, setCustomers] = useState([]);
// //   const [name, setName] = useState("");
// //   const [email, setEmail] = useState("");
// //   const [search, setSearch] = useState("");
// //   const [editingId, setEditingId] = useState(null);
// //   const [loading, setLoading] = useState(false);
// //   const [saving, setSaving] = useState(false);
// //   const [message, setMessage] = useState("");
// //   const [error, setError] = useState("");

// //   // GET ALL CUSTOMERS
// //   const fetchCustomers = async () => {
// //     try {
// //       setLoading(true);
// //       setError("");

// //       const response = await fetch(API_URL);
// //       const data = await response.json();

// //       if (!response.ok) {
// //         throw new Error(data.message || "Failed to fetch customers");
// //       }

// //       setCustomers(data.customers || []);
// //     } catch (err) {
// //       setError(err.message);
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   useEffect(() => {
// //     fetchCustomers();
// //   }, []);

// //   // CREATE OR UPDATE CUSTOMER
// //   const handleSubmit = async (e) => {
// //     e.preventDefault();

// //     if (!name.trim()) {
// //       setError("Customer name is required");
// //       return;
// //     }

// //     try {
// //       setSaving(true);
// //       setError("");
// //       setMessage("");

// //       const isEditing = editingId !== null;

// //       const response = await fetch(
// //         isEditing ? `${API_URL}/${editingId}` : API_URL,
// //         {
// //           method: isEditing ? "PUT" : "POST",
// //           headers: {
// //             "Content-Type": "application/json",
// //           },
// //           body: JSON.stringify({
// //             name: name.trim(),
// //             email: email.trim(),
// //           }),
// //         },
// //       );

// //       const data = await response.json();

// //       if (!response.ok) {
// //         throw new Error(data.message || "Operation failed");
// //       }

// //       setMessage(data.message);
// //       resetForm();
// //       await fetchCustomers();
// //     } catch (err) {
// //       setError(err.message);
// //     } finally {
// //       setSaving(false);
// //     }
// //   };

// //   // EDIT CUSTOMER
// //   const handleEdit = (customer) => {
// //     setEditingId(customer.id);
// //     setName(customer.name || "");
// //     setEmail(customer.email || "");
// //     setMessage("");
// //     setError("");

// //     window.scrollTo({
// //       top: 0,
// //       behavior: "smooth",
// //     });
// //   };

// //   // DELETE CUSTOMER
// //   const handleDelete = async (id) => {
// //     const confirmed = window.confirm(
// //       "Are you sure you want to delete this customer?",
// //     );

// //     if (!confirmed) return;

// //     try {
// //       setError("");
// //       setMessage("");

// //       const response = await fetch(`${API_URL}/${id}`, {
// //         method: "DELETE",
// //       });

// //       const data = await response.json();

// //       if (!response.ok) {
// //         throw new Error(data.message || "Failed to delete customer");
// //       }

// //       setMessage(data.message);
// //       await fetchCustomers();
// //     } catch (err) {
// //       setError(err.message);
// //     }
// //   };

// //   // RESET FORM
// //   const resetForm = () => {
// //     setName("");
// //     setEmail("");
// //     setEditingId(null);
// //   };

// //   // SEARCH
// //   const filteredCustomers = customers.filter((customer) => {
// //     const query = search.toLowerCase();

// //     return (
// //       customer.name?.toLowerCase().includes(query) ||
// //       customer.email?.toLowerCase().includes(query) ||
// //       String(customer.id).includes(query)
// //     );
// //   });

// //   return (
// //     <main className="min-h-screen bg-slate-50 px-4 py-10 md:px-8">
// //       <div className="mx-auto max-w-6xl">
// //         {/* HEADER */}
// //         <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
// //           <div className="flex items-center gap-3">
// //             <div className="rounded-xl bg-blue-600 p-3 text-white">
// //               <Users size={26} />
// //             </div>

// //             <div>
// //               <h1 className="text-2xl font-bold text-slate-900">
// //                 Customer Management
// //               </h1>
// //               <p className="text-sm text-slate-500">
// //                 Manage your customers and test customer APIs
// //               </p>
// //             </div>
// //           </div>

// //           <button
// //             onClick={fetchCustomers}
// //             disabled={loading}
// //             className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
// //           >
// //             <RefreshCw size={16} />
// //             Refresh
// //           </button>
// //         </div>

// //         {/* NOTIFICATIONS */}
// //         {message && (
// //           <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
// //             {message}
// //           </div>
// //         )}

// //         {error && (
// //           <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
// //             {error}
// //           </div>
// //         )}

// //         {/* CUSTOMER FORM */}
// //         <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
// //           <div className="mb-6 flex items-center gap-2">
// //             {editingId ? (
// //               <Pencil size={20} className="text-blue-600" />
// //             ) : (
// //               <Plus size={20} className="text-blue-600" />
// //             )}

// //             <h2 className="text-lg font-semibold text-slate-900">
// //               {editingId ? "Update Customer" : "Create New Customer"}
// //             </h2>
// //           </div>

// //           <form onSubmit={handleSubmit}>
// //             <div className="grid gap-5 md:grid-cols-2">
// //               <div>
// //                 <label className="mb-2 block text-sm font-medium text-slate-700">
// //                   Customer Name *
// //                 </label>

// //                 <div className="flex items-center rounded-lg border border-slate-300 px-3 focus-within:border-blue-500">
// //                   <User size={18} className="text-slate-400" />
// //                   <input
// //                     type="text"
// //                     value={name}
// //                     onChange={(e) => setName(e.target.value)}
// //                     placeholder="Enter customer name"
// //                     className="w-full bg-transparent px-3 py-3 text-sm outline-none"
// //                   />
// //                 </div>
// //               </div>

// //               <div>
// //                 <label className="mb-2 block text-sm font-medium text-slate-700">
// //                   Email Address
// //                 </label>

// //                 <div className="flex items-center rounded-lg border border-slate-300 px-3 focus-within:border-blue-500">
// //                   <Mail size={18} className="text-slate-400" />
// //                   <input
// //                     type="email"
// //                     value={email}
// //                     onChange={(e) => setEmail(e.target.value)}
// //                     placeholder="Enter email address"
// //                     className="w-full bg-transparent px-3 py-3 text-sm outline-none"
// //                   />
// //                 </div>
// //               </div>
// //             </div>

// //             <div className="mt-6 flex flex-wrap gap-3">
// //               <button
// //                 type="submit"
// //                 disabled={saving}
// //                 className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
// //               >
// //                 {saving ? (
// //                   <Loader2 size={17} className="animate-spin" />
// //                 ) : editingId ? (
// //                   <Pencil size={17} />
// //                 ) : (
// //                   <Plus size={17} />
// //                 )}

// //                 {saving
// //                   ? "Saving..."
// //                   : editingId
// //                     ? "Update Customer"
// //                     : "Create Customer"}
// //               </button>

// //               {editingId && (
// //                 <button
// //                   type="button"
// //                   onClick={resetForm}
// //                   className="flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
// //                 >
// //                   <X size={17} />
// //                   Cancel
// //                 </button>
// //               )}
// //             </div>
// //           </form>
// //         </section>

// //         {/* CUSTOMER LIST */}
// //         <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
// //           <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
// //             <div>
// //               <h2 className="text-xl font-bold text-slate-900">
// //                 All Customers
// //               </h2>
// //               <p className="mt-1 text-sm text-slate-500">
// //                 {customers.length} customers registered
// //               </p>
// //             </div>

// //             <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3">
// //               <Search size={18} className="text-slate-400" />
// //               <input
// //                 type="text"
// //                 value={search}
// //                 onChange={(e) => setSearch(e.target.value)}
// //                 placeholder="Search customers..."
// //                 className="w-48 py-2.5 text-sm outline-none"
// //               />
// //             </div>
// //           </div>

// //           <div className="overflow-x-auto">
// //             <table className="w-full text-left text-sm">
// //               <thead className="bg-slate-50 text-slate-600">
// //                 <tr>
// //                   <th className="p-4">ID</th>
// //                   <th className="p-4">Customer Name</th>
// //                   <th className="p-4">Email</th>
// //                   <th className="p-4">Created At</th>
// //                   <th className="p-4 text-right">Actions</th>
// //                 </tr>
// //               </thead>

// //               <tbody>
// //                 {loading ? (
// //                   <tr>
// //                     <td colSpan="5" className="p-10 text-center text-slate-500">
// //                       <Loader2 className="mx-auto mb-2 animate-spin" />
// //                       Loading customers...
// //                     </td>
// //                   </tr>
// //                 ) : filteredCustomers.length === 0 ? (
// //                   <tr>
// //                     <td colSpan="5" className="p-10 text-center text-slate-500">
// //                       No customers found.
// //                     </td>
// //                   </tr>
// //                 ) : (
// //                   filteredCustomers.map((customer) => (
// //                     <tr
// //                       key={customer.id}
// //                       className="border-t border-slate-100 hover:bg-slate-50"
// //                     >
// //                       <td className="p-4 font-medium text-slate-700">
// //                         #{customer.id}
// //                       </td>

// //                       <td className="p-4 font-semibold text-slate-900">
// //                         {customer.name}
// //                       </td>

// //                       <td className="p-4 text-slate-600">
// //                         {customer.email || "-"}
// //                       </td>

// //                       <td className="p-4 text-slate-500">
// //                         {customer.createdAt
// //                           ? new Date(customer.createdAt).toLocaleDateString()
// //                           : "-"}
// //                       </td>

// //                       <td className="p-4">
// //                         <div className="flex justify-end gap-2">
// //                           <button
// //                             onClick={() => handleEdit(customer)}
// //                             title="Edit customer"
// //                             className="rounded-lg border p-2 text-blue-600 hover:bg-blue-50"
// //                           >
// //                             <Pencil size={16} />
// //                           </button>

// //                           <button
// //                             onClick={() => handleDelete(customer.id)}
// //                             title="Delete customer"
// //                             className="rounded-lg border p-2 text-red-600 hover:bg-red-50"
// //                           >
// //                             <Trash2 size={16} />
// //                           </button>
// //                         </div>
// //                       </td>
// //                     </tr>
// //                   ))
// //                 )}
// //               </tbody>
// //             </table>
// //           </div>
// //         </section>
// //       </div>
// //     </main>
// //   );
// // }
