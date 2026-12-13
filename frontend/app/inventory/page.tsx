
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = "http://192.168.1.40:8000";
const LOW_STOCK_LIMIT = 10;

type Product = {
  id: number;
  name: string;
  sku: string;
  price: number;
  quantity: number;
};

type StockFilter = "all" | "in-stock" | "low-stock" | "out-of-stock";

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StockFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch products from backend
  const loadInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/products?page=1&limit=100`
      );

      if (!response.ok) {
        throw new Error("Unable to load inventory.");
      }

      const data = await response.json();

      setProducts(
        Array.isArray(data) ? data : (data.products ?? [])
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  // Calculate inventory statistics
  const totalUnits = products.reduce(
    (sum, product) => sum + product.quantity,
    0
  );

  const lowStock = products.filter(
    (product) =>
      product.quantity > 0 &&
      product.quantity <= LOW_STOCK_LIMIT
  ).length;

  const outOfStock = products.filter(
    (product) => product.quantity === 0
  ).length;

  const inventoryValue = products.reduce(
    (sum, product) =>
      sum + product.price * product.quantity,
    0
  );

  // Search and filter
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchMatch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.sku.toLowerCase().includes(search.toLowerCase());

      let statusMatch = true;

      if (filter === "in-stock") {
        statusMatch = product.quantity > LOW_STOCK_LIMIT;
      } else if (filter === "low-stock") {
        statusMatch =
          product.quantity > 0 &&
          product.quantity <= LOW_STOCK_LIMIT;
      } else if (filter === "out-of-stock") {
        statusMatch = product.quantity === 0;
      }

      return searchMatch && statusMatch;
    });
  }, [products, search, filter]);

  function getStockStatus(quantity: number) {
    if (quantity === 0) {
      return {
        label: "Out of stock",
        style: "bg-red-50 text-red-600",
      };
    }

    if (quantity <= LOW_STOCK_LIMIT) {
      return {
        label: "Low stock",
        style: "bg-amber-50 text-amber-700",
      };
    }

    return {
      label: "In stock",
      style: "bg-emerald-50 text-emerald-700",
    };
  }

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-indigo-600">
              Inventory workspace
            </p>

            <h1 className="mt-1 text-3xl font-bold text-slate-900">
              Inventory
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Monitor stock levels and manage inventory availability.
            </p>
          </div>

          <button
            onClick={loadInventory}
            disabled={loading}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            ↻ Refresh inventory
          </button>
        </div>

        {/* Statistics */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total products"
            value={products.length.toLocaleString("en-IN")}
            icon="▣"
            color="indigo"
          />

          <StatCard
            label="Units in stock"
            value={totalUnits.toLocaleString("en-IN")}
            icon="▦"
            color="blue"
          />

          <StatCard
            label="Low stock items"
            value={lowStock.toLocaleString("en-IN")}
            icon="⚑"
            color="amber"
          />

          <StatCard
            label="Out of stock"
            value={outOfStock.toLocaleString("en-IN")}
            icon="◉"
            color="red"
          />
        </div>

        {/* Inventory Value */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total inventory value
          </p>

          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            {formatCurrency(inventoryValue)}
          </h2>

          <p className="mt-2 text-xs text-slate-400">
            Calculated using product price × available quantity.
          </p>
        </div>

        {/* Inventory Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          {/* Search and Filter */}
          <div className="mb-6 flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Stock Overview
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Monitor and track your product stock levels.
              </p>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by product name or SKU..."
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 lg:max-w-sm"
              />

              <select
                value={filter}
                onChange={(e) =>
                  setFilter(e.target.value as StockFilter)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 lg:w-56"
              >
                <option value="all">All products</option>
                <option value="in-stock">In stock</option>
                <option value="low-stock">Low stock</option>
                <option value="out-of-stock">Out of stock</option>
              </select>
            </div>
          </div>

          {/* Loading / Error */}
          {loading ? (
            <div className="py-16 text-center text-slate-500">
              Loading inventory...
            </div>
          ) : error ? (
            <div className="py-16 text-center">
              <p className="text-sm text-red-600">{error}</p>

              <button
                onClick={loadInventory}
                className="mt-3 text-sm font-semibold text-indigo-600"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              <div className="mb-4 text-sm text-slate-500">
                Showing {filteredProducts.length} of {products.length} products
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">

                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                      <th className="px-3 py-4">Product</th>
                      <th className="px-3 py-4">SKU</th>
                      <th className="px-3 py-4">Price</th>
                      <th className="px-3 py-4">Quantity</th>
                      <th className="px-3 py-4">Stock status</th>
                      <th className="px-3 py-4">Stock value</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.map((product) => {
                      const status = getStockStatus(product.quantity);

                      return (
                        <tr
                          key={product.id}
                          className="border-b border-slate-100 transition hover:bg-slate-50"
                        >
                          <td className="px-3 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600">
                                {product.name.charAt(0).toUpperCase()}
                              </div>

                              <span className="font-semibold text-slate-800">
                                {product.name}
                              </span>
                            </div>
                          </td>

                          <td className="px-3 py-4 text-slate-500">
                            {product.sku}
                          </td>

                          <td className="px-3 py-4 text-slate-700">
                            {formatCurrency(product.price)}
                          </td>

                          <td className="px-3 py-4 font-semibold text-slate-800">
                            {product.quantity.toLocaleString("en-IN")}
                          </td>

                          <td className="px-3 py-4">
                            <span
                              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status.style}`}
                            >
                              {status.label}
                            </span>
                          </td>

                          <td className="px-3 py-4 font-medium text-slate-700">
                            {formatCurrency(
                              product.price * product.quantity
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {filteredProducts.length === 0 && (
                  <div className="py-16 text-center">
                    <p className="font-semibold text-slate-700">
                      No products found
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      Try changing your search or filter.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        <p className="mt-4 text-xs text-slate-400">
          Low stock threshold: {LOW_STOCK_LIMIT} units or fewer.
        </p>

      </div>
    </main>
  );
}

// Statistics Card
function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: string;
  color: string;
}) {
  const colors: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${colors[color]}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}
