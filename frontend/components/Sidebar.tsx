
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navItems = [
  { icon: "▦", label: "Overview", href: "/" },
  { icon: "▣", label: "Products", href: "/products" },
  { icon: "▤", label: "Categories", href: "/categories" },
  { icon: "◆", label: "Brands", href: "/brands" },
  { icon: "▥", label: "Inventory", href: "/inventory" },
  { icon: "↕", label: "Stock movements", href: "/stock-movements" },
  { icon: "▧", label: "Reports", href: "/reports" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // Lock background scrolling while mobile sidebar is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;

    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
    };
  }, [isOpen]);

  // Close drawer when navigating to another page
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  function Navigation() {
    return (
      <nav className="space-y-1">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsOpen(false)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className="w-5 text-center text-lg">
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden min-h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-5 md:flex">
        <div className="mb-10">
          <Logo />
        </div>

        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>

        <Navigation />

        <BottomCard />
      </aside>

      {/* Mobile Header */}
      <header className="fixed inset-x-0 top-0 z-[60] flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:hidden">
        <Logo />

        <button
          type="button"
          onClick={() => setIsOpen((previous) => !previous)}
          aria-label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-700 transition hover:bg-slate-50"
        >
          {isOpen ? "✕" : "☰"}
        </button>
      </header>

      {/* Mobile Overlay */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 md:hidden"
        />
      )}

      {/* Mobile Drawer */}
      <aside
        aria-hidden={!isOpen}
        className={`fixed bottom-0 right-0 top-16 z-50 flex w-72 max-w-[85vw] flex-col overflow-y-auto overscroll-contain border-l border-slate-200 bg-white p-5 shadow-xl transition-transform duration-300 ease-in-out md:hidden ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>

        <Navigation />

        <BottomCard />
      </aside>
    </>
  );
}

function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-xl font-bold text-white">
        S
      </div>

      <div className="min-w-0">
        <h2 className="whitespace-nowrap text-xl font-bold text-slate-900">
          StockFlow
        </h2>
        <p className="whitespace-nowrap text-xs text-slate-400">
          Inventory workspace
        </p>
      </div>
    </Link>
  );
}

function BottomCard() {
  return (
    <div className="mt-auto border-t border-slate-100 pt-5">
      <div className="rounded-xl bg-slate-50 p-4">
        <p className="text-sm font-semibold text-slate-800">
          StockFlow
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Inventory management system
        </p>
      </div>
    </div>
  );
}
