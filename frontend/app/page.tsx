"use client";
import Link from "next/link";

import { useEffect, useMemo, useState } from "react";

type ApiProduct = {
  id: number;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  category_id: number | null;
  brand_id: number | null;
};

const API_URL = "http://192.168.1.40:8000";

const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

function getStatus(quantity: number) {
  if (quantity === 0) return "Out of stock";
  if (quantity <= 10) return "Low stock";
  return "In stock";
}

export default function Home() {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [activeNav, setActiveNav] = useState("Overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ page: "1", limit: "100" });
        const response = await fetch(
          `${API_URL}/products?${params.toString()}`,
        );
        if (!response.ok) {
          throw new Error(`API returned HTTP ${response.status}`);
        }
        const data: ApiProduct[] = await response.json();
        console.log("Products received by React:", data);
        console.log("Is data an array?", Array.isArray(data));
        console.log("Number of products:", data.length);

        if (!cancelled) {
          setProducts(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not connect to the StockFlow API.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      const text = `${p.name} ${p.sku}`.toLowerCase();
      const matchesSearch = text.includes(search.toLowerCase());
      const status = getStatus(p.quantity);
      const matchesFilter = filter === "All" || status === filter;
      return matchesSearch && matchesFilter;
    });
  }, [products, search, filter]);

  const totalUnits = products.reduce((sum, p) => sum + p.quantity, 0);
  const lowStock = products.filter(
    (p) => p.quantity > 0 && p.quantity <= 10,
  ).length;
  const outOfStock = products.filter((p) => p.quantity === 0).length;
  const inventoryValue = products.reduce(
    (sum, p) => sum + p.quantity * p.price,
    0,
  );
  const healthyStock = products.length - lowStock - outOfStock;

  const navItems = [
    ["▦", "Overview"],
    ["▤", "Products"],
    ["◇", "Categories"],
    ["↕", "Stock movements"],
    ["⌁", "Reports"],
  ];

  return (
    <main className="min-h-screen bg-[#f6f7fb] text-slate-900">
      <div className="flex min-h-screen">

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur md:px-9">
            <div>
              <div className="text-xs text-slate-400">
                Workspace / {activeNav}
              </div>
              <h1 className="text-xl font-bold tracking-tight">{activeNav}</h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                ● API connected
              </div>
              <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">
                  A
                </div>
                <div className="hidden sm:block">
                  <div className="text-sm font-semibold">Admin</div>
                  <div className="text-[11px] text-slate-400">
                    Workspace owner
                  </div>
                </div>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] space-y-6 p-5 md:p-9">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="text-sm font-medium text-indigo-600">
                  Live inventory data
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
                  Good to see you, Admin <span>✦</span>
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Your StockFlow inventory, fetched from the backend.
                </p>
              </div>
              <button
                onClick={() => window.location.reload()}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
              >
                ↻ Refresh data
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                <strong>Could not load products.</strong> {error}
                <p className="mt-1 text-xs">
                  Check that FastAPI is running at {API_URL} and CORS allows
                  http://localhost:3000.
                </p>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat
                title="Products loaded"
                value={loading ? "…" : products.length.toLocaleString("en-IN")}
                note="First 100 records from API"
                icon="▤"
                tint="indigo"
              />
              <Stat
                title="Units in stock"
                value={loading ? "…" : totalUnits.toLocaleString("en-IN")}
                note="Across loaded products"
                icon="▦"
                tint="blue"
              />
              <Stat
                title="Low stock items"
                value={loading ? "…" : String(lowStock)}
                note="Quantity from 1 to 10"
                icon="⚑"
                tint="amber"
              />
              <Stat
                title="Out of stock"
                value={loading ? "…" : String(outOfStock)}
                note="Quantity is zero"
                icon="◉"
                tint="rose"
              />
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold">Inventory overview</h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Estimated value of loaded products
                    </p>
                  </div>
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-600">
                    Live API data
                  </span>
                </div>
                <div className="mt-5 text-3xl font-bold tracking-tight">
                  {loading ? "…" : money(inventoryValue)}
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  Quantity × product price
                </div>
                <div className="mt-6 h-[150px] w-full">
                  <svg
                    viewBox="0 0 650 150"
                    preserveAspectRatio="none"
                    className="h-full w-full"
                  >
                    {[25, 65, 105, 145].map((y) => (
                      <line
                        key={y}
                        x1="0"
                        y1={y}
                        x2="650"
                        y2={y}
                        stroke="#eef0f5"
                        strokeDasharray="4 6"
                      />
                    ))}
                    <path
                      d="M0 112 C45 105 55 78 100 88 S165 116 210 76 S280 82 325 59 S390 85 430 47 S500 62 540 34 S610 50 650 15 L650 150 L0 150Z"
                      fill="url(#stockArea)"
                    />
                    <path
                      d="M0 112 C45 105 55 78 100 88 S165 116 210 76 S280 82 325 59 S390 85 430 47 S500 62 540 34 S610 50 650 15"
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient
                        id="stockArea"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#818cf8"
                          stopOpacity=".22"
                        />
                        <stop
                          offset="100%"
                          stopColor="#818cf8"
                          stopOpacity="0"
                        />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
                <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-400">
                  <span>MON</span>
                  <span>TUE</span>
                  <span>WED</span>
                  <span>THU</span>
                  <span>FRI</span>
                  <span>SAT</span>
                  <span>SUN</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
                <div>
                  <h3 className="font-bold">Stock health</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Availability of loaded products
                  </p>
                </div>
                <div className="my-6 flex items-center justify-center">
                  <div
                    className="relative grid h-40 w-40 place-items-center rounded-full"
                    style={{
                      background: `conic-gradient(#6366f1 0 ${products.length ? (healthyStock / products.length) * 100 : 0}%, #fbbf24 ${products.length ? (healthyStock / products.length) * 100 : 0}% ${products.length ? ((healthyStock + lowStock) / products.length) * 100 : 0}%, #fb7185 ${products.length ? ((healthyStock + lowStock) / products.length) * 100 : 0}% 100%)`,
                    }}
                  >
                    <div className="grid h-28 w-28 place-items-center rounded-full bg-white">
                      <div className="text-center">
                        <div className="text-3xl font-bold">
                          {loading ? "…" : products.length}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Loaded products
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <Legend
                    color="bg-indigo-500"
                    label="Healthy stock"
                    value={`${healthyStock} items`}
                  />
                  <Legend
                    color="bg-amber-400"
                    label="Low stock"
                    value={`${lowStock} items`}
                  />
                  <Legend
                    color="bg-rose-400"
                    label="Out of stock"
                    value={`${outOfStock} items`}
                  />
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:px-6">
                <div>
                  <h3 className="font-bold">Product inventory</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Products returned by your FastAPI service
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
                    <span className="text-slate-400">⌕</span>
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search loaded products..."
                      className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 sm:w-48"
                    />
                  </div>
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none"
                  >
                    <option>All</option>
                    <option>In stock</option>
                    <option>Low stock</option>
                    <option>Out of stock</option>
                  </select>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Product</th>
                      <th className="px-4 py-4 font-semibold">SKU</th>
                      <th className="px-4 py-4 font-semibold">Category ID</th>
                      <th className="px-4 py-4 font-semibold">Price</th>
                      <th className="px-4 py-4 font-semibold">Available</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-6 py-12 text-center text-slate-400"
                        >
                          Loading products from MySQL…
                        </td>
                      </tr>
                    )}
                    {!loading &&
                      visibleProducts.map((p) => {
                        const status = getStatus(p.quantity);
                        return (
                          <tr
                            key={p.id}
                            className="transition hover:bg-slate-50/70"
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-lg text-indigo-600">
                                  ▤
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-800">
                                    {p.name}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    Product #{p.id}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 font-mono text-xs text-slate-400">
                              {p.sku}
                            </td>
                            <td className="px-4 py-4 text-slate-500">
                              {p.category_id ?? "—"}
                            </td>
                            <td className="px-4 py-4 font-medium">
                              {money(p.price)}
                            </td>
                            <td className="px-4 py-4 font-semibold">
                              {p.quantity}
                            </td>
                            <td className="px-6 py-4">
                              <Status status={status} />
                            </td>
                          </tr>
                        );
                      })}
                    {!loading && !error && visibleProducts.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-6 py-12 text-center text-sm text-slate-400"
                        >
                          No products match your search or filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
                <span>
                  Showing {visibleProducts.length} of {products.length} loaded
                  products
                </span>
                <span>API: {API_URL}</span>
              </div>
            </div>
            <p className="pb-3 text-center text-[11px] text-slate-400">
              StockFlow · Inventory management made simple
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function Stat({
  title,
  value,
  note,
  icon,
  tint,
}: {
  title: string;
  value: string;
  note: string;
  icon: string;
  tint: string;
}) {
  const styles: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    blue: "bg-sky-50 text-sky-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{title}</span>
        <span
          className={`grid h-10 w-10 place-items-center rounded-xl text-lg ${styles[tint]}`}
        >
          {icon}
        </span>
      </div>
      <div className="mt-4 text-3xl font-bold tracking-tight">{value}</div>
      <div className="mt-1 text-xs text-slate-400">{note}</div>
    </div>
  );
}

function Status({ status }: { status: string }) {
  const style =
    status === "In stock"
      ? "bg-emerald-50 text-emerald-700"
      : status === "Low stock"
        ? "bg-amber-50 text-amber-700"
        : "bg-rose-50 text-rose-700";
  return (
    <span
      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${style}`}
    >
      {status}
    </span>
  );
}

function Legend({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between text-xs">
      <div className="flex items-center gap-2 text-slate-500">
        <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
        {label}
      </div>
      <span className="font-semibold text-slate-700">{value}</span>
    </div>
  );
}
