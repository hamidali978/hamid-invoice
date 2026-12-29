"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CreditCard,
  FileText,
  Home,
  Menu,
  Package,
  Settings,
  Users,
  X,
} from "lucide-react";

const NAV = [
  ["Invoices", FileText, "/"],
  ["Clients", Users, "/customers"],
  //   ["Products", Package, "/products"],
  //   ["Payments", CreditCard, "/payments"],
  //   ["Reports", BarChart3, "/reports"],
  ["Import", Home, "/import"],
  //   ["Settings", Settings, "/settings"],
];

export default function Sidebar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  // "/invoices" is the same screen as home, so highlight Invoices there too
  const active = pathname === "/invoices" ? "/" : pathname;
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      {/* MOBILE TOP BAR */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-violet-900 px-4 py-3 text-white lg:hidden">
        <Link href="/" className="text-lg font-bold">
          Wise Invoice
        </Link>
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
          className="rounded-lg bg-white/10 p-2"
        >
          <Menu size={22} />
        </button>
      </div>
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-indigo-950/60 lg:hidden"
          onClick={closeMenu}
        />
      )}

      {/* SIDEBAR: slides over on phones, stays in place on desktop */}
      <aside
        className={`${menuOpen ? "flex" : "hidden"} fixed inset-y-0 left-0 z-50 w-64 shrink-0 flex-col overflow-y-auto bg-gradient-to-b from-violet-800 via-violet-950 to-purple-700 p-4 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh`}
      >
        <button
          type="button"
          aria-label="Close menu"
          onClick={closeMenu}
          className="mb-2 self-end rounded-lg p-1 lg:hidden"
        >
          <X size={22} />
        </button>
        <Link
          href="/"
          onClick={closeMenu}
          className="mb-8 flex items-center gap-3 px-2"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-300 to-violet-500 text-2xl font-black">
            W
          </span>
          <div>
            <p className="text-xl font-bold">Wise Invoice</p>
            <p className="text-xs text-violet-200">Business Management</p>
          </div>
        </Link>
        <nav className="space-y-1">
          {NAV.map(([label, Icon, href]) => (
            <Link
              key={label}
              href={href}
              onClick={closeMenu}
              className={`flex items-center gap-4 rounded-xl px-5 py-3.5 text-sm font-medium ${active === href ? "bg-violet-600 shadow-lg" : "hover:bg-white/10"}`}
            >
              <Icon size={21} /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-white/10 p-6 text-center">
          <FileText size={56} className="mx-auto mb-3" />
          <p className="font-semibold">Create & manage invoices easily</p>
        </div>
      </aside>
    </>
  );
}

// "use client";

// import { useState } from "react";
// import { usePathname } from "next/navigation";
// import {
//   BarChart3,
//   CreditCard,
//   FileText,
//   Home,
//   Menu,
//   Package,
//   Settings,
//   Users,
//   X,
// } from "lucide-react";

// const NAV = [
//   ["Clients", Users, "/customers"],
//   //   ["Products", Package, "/products"],
//   //   ["Payments", CreditCard, "/payments"],
//   //   ["Reports", BarChart3, "/reports"],
//   ["Import", Home, "/import"],
//   //   ["Settings", Settings, "/settings"],
// ];

// export default function Sidebar() {
//   const [menuOpen, setMenuOpen] = useState(false);
//   const pathname = usePathname();
//   const active = pathname === "/" ? "/invoices" : pathname;

//   return (
//     <>
//       {/* MOBILE TOP BAR */}
//       <div className="sticky top-0 z-30 flex items-center justify-between bg-violet-900 px-4 py-3 text-white lg:hidden">
//         <p className="text-lg font-bold">MifyBooks</p>
//         <button
//           type="button"
//           aria-label="Open menu"
//           onClick={() => setMenuOpen(true)}
//           className="rounded-lg bg-white/10 p-2"
//         >
//           <Menu size={22} />
//         </button>
//       </div>
//       {menuOpen && (
//         <div
//           className="fixed inset-0 z-40 bg-indigo-950/60 lg:hidden"
//           onClick={() => setMenuOpen(false)}
//         />
//       )}

//       {/* SIDEBAR: slides over on phones, stays in place on desktop */}
//       <aside
//         className={`${menuOpen ? "flex" : "hidden"} fixed inset-y-0 left-0 z-50 w-64 shrink-0 flex-col overflow-y-auto bg-gradient-to-b from-violet-800 via-violet-950 to-purple-700 p-4 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh`}
//       >
//         <button
//           type="button"
//           aria-label="Close menu"
//           onClick={() => setMenuOpen(false)}
//           className="mb-2 self-end rounded-lg p-1 lg:hidden"
//         >
//           <X size={22} />
//         </button>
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
//               className={`flex items-center gap-4 rounded-xl px-5 py-3.5 text-sm font-medium ${active === href ? "bg-violet-600 shadow-lg" : "hover:bg-white/10"}`}
//             >
//               <Icon size={21} /> {label}
//             </a>
//           ))}
//         </nav>
//         <div className="mt-auto rounded-2xl bg-white/10 p-6 text-center">
//           <FileText size={56} className="mx-auto mb-3" />
//           <p className="font-semibold">Create & manage invoices easily</p>
//         </div>
//       </aside>
//     </>
//   );
// }
