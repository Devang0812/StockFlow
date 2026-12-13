
"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL = "http://192.168.1.40:8000";
const LOW_STOCK_LIMIT = 10;

type Product = {
  id: number;
  name: string;
  sku: string;
  price: number;
  quantity: number;
};

export default function ReportsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchProducts() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/products?page=1&limit=100`
      );

      if (!response.ok) {
        throw new Error(`Unable to load products (${response.status})`);
      }

      const data = await response.json();

      const list = Array.isArray(data)
        ? data
        : data.products || [];

      setProducts(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  const totalProducts = products.length;

  const totalUnits = products.reduce(
    (sum, product) => sum + Number(product.quantity || 0),
    0
  );

  const inventoryValue = products.reduce(
    (sum, product) =>
      sum + Number(product.price || 0) * Number(product.quantity || 0),
    0
  );

  const lowStock = products.filter(
    (product) =>
      Number(product.quantity) > 0 &&
      Number(product.quantity) <= LOW_STOCK_LIMIT
  );

  const outOfStock = products.filter(
    (product) => Number(product.quantity) === 0
  );

  const inStock = products.filter(
    (product) => Number(product.quantity) > LOW_STOCK_LIMIT
  );

  const topProducts = useMemo(() => {
    return [...products]
      .sort(
        (a, b) =>
          b.price * b.quantity - a.price * a.quantity
      )
      .slice(0, 5);
  }, [products]);

  const maxValue = Math.max(
    ...topProducts.map((product) => product.price * product.quantity),
    1
  );

  function formatCurrency(value: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  }

  function downloadCSV() {
    const headers = [
      "Product ID",
      "Product Name",
      "SKU",
      "Price",
      "Quantity",
      "Inventory Value",
      "Stock Status",
    ];

    const rows = products.map((product) => {
      const quantity = Number(product.quantity || 0);
      const value = Number(product.price || 0) * quantity;

      const status =
        quantity === 0
          ? "Out of stock"
          : quantity <= LOW_STOCK_LIMIT
          ? "Low stock"
          : "In stock";

      return [
        product.id,
        product.name,
        product.sku,
        product.price,
        quantity,
        value,
        status,
      ];
    });

    const csv = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((cell) =>
            `"${String(cell ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "stockflow-inventory-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-slate-50">
        <p className="text-slate-500">Loading inventory report...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full space-y-7 bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-indigo-600">
            Inventory workspace
          </p>

          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Reports
          </h1>

          <p className="mt-2 text-slate-500">
            Understand your inventory performance at a glance.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={fetchProducts}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            ↻ Refresh
          </button>

          <button
            onClick={downloadCSV}
            disabled={products.length === 0}
            className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            ↓ Export CSV
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-600">{error}</p>
          <button
            onClick={fetchProducts}
            className="mt-2 font-semibold text-indigo-600"
          >
            Try again
          </button>
        </div>
      )}

      {!error && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <ReportCard
              title="Total products"
              value={totalProducts.toLocaleString("en-IN")}
              description="Products loaded"
              icon="▣"
              color="indigo"
            />

            <ReportCard
              title="Total stock units"
              value={totalUnits.toLocaleString("en-IN")}
              description="Units available"
              icon="▤"
              color="blue"
            />

            <ReportCard
              title="Inventory value"
              value={formatCurrency(inventoryValue)}
              description="Price × quantity"
              icon="₹"
              color="green"
            />

            <ReportCard
              title="Low stock items"
              value={lowStock.length.toLocaleString("en-IN")}
              description={`Stock between 1 and ${LOW_STOCK_LIMIT}`}
              icon="!"
              color="orange"
            />
          </div>

          {/* Stock overview */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900">
                Stock Overview
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Distribution of products by stock status.
              </p>

              <div className="mt-8 space-y-6">

                <StockBar
                  label="In stock"
                  count={inStock.length}
                  total={totalProducts}
                  color="bg-green-500"
                />

                <StockBar
                  label="Low stock"
                  count={lowStock.length}
                  total={totalProducts}
                  color="bg-orange-500"
                />

                <StockBar
                  label="Out of stock"
                  count={outOfStock.length}
                  total={totalProducts}
                  color="bg-red-500"
                />

              </div>

              <div className="mt-8 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 text-center">
                <div>
                  <p className="text-xl font-bold text-green-600">
                    {inStock.length}
                  </p>
                  <p className="text-xs text-slate-500">In stock</p>
                </div>

                <div>
                  <p className="text-xl font-bold text-orange-600">
                    {lowStock.length}
                  </p>
                  <p className="text-xs text-slate-500">Low stock</p>
                </div>

                <div>
                  <p className="text-xl font-bold text-red-600">
                    {outOfStock.length}
                  </p>
                  <p className="text-xs text-slate-500">Out of stock</p>
                </div>
              </div>
            </div>

            {/* Inventory value */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900">
                Inventory Valuation
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Estimated value of currently loaded products.
              </p>

              <div className="mt-8">
                <p className="text-sm text-slate-500">
                  Total inventory value
                </p>

                <p className="mt-2 break-words text-3xl font-bold text-slate-900 sm:text-4xl">
                  {formatCurrency(inventoryValue)}
                </p>

                <div className="mt-8 rounded-xl bg-indigo-50 p-5">
                  <p className="text-sm font-medium text-indigo-700">
                    How is this calculated?
                  </p>

                  <p className="mt-2 text-sm text-indigo-600">
                    Inventory value = Product price × Available quantity
                  </p>
                </div>

                <div className="mt-6 flex justify-between border-b border-slate-100 py-3">
                  <span className="text-sm text-slate-500">
                    Total products
                  </span>
                  <strong>{totalProducts}</strong>
                </div>

                <div className="flex justify-between py-3">
                  <span className="text-sm text-slate-500">
                    Total stock units
                  </span>
                  <strong>{totalUnits.toLocaleString("en-IN")}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Top products */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Top Products by Inventory Value
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Five products with the highest current inventory value.
              </p>
            </div>

            {topProducts.length === 0 ? (
              <p className="py-12 text-center text-slate-500">
                No product data available.
              </p>
            ) : (
              <div className="mt-6 space-y-6">
                {topProducts.map((product, index) => {
                  const value =
                    Number(product.price) * Number(product.quantity);

                  const percentage = (value / maxValue) * 100;

                  return (
                    <div key={product.id}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-800">
                            {index + 1}. {product.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            SKU: {product.sku}
                          </p>
                        </div>

                        <p className="font-semibold text-slate-900">
                          {formatCurrency(value)}
                        </p>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-500 transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Low stock table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Low Stock Report
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Products that need attention.
                </p>
              </div>

              <span className="w-fit rounded-full bg-orange-50 px-3 py-1 text-sm font-semibold text-orange-700">
                {lowStock.length} items
              </span>
            </div>

            {lowStock.length === 0 ? (
              <p className="py-12 text-center text-slate-500">
                Great! No low-stock products found.
              </p>
            ) : (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[550px] text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-sm text-slate-500">
                      <th className="px-4 py-4 font-semibold">Product</th>
                      <th className="px-4 py-4 font-semibold">SKU</th>
                      <th className="px-4 py-4 font-semibold">Quantity</th>
                      <th className="px-4 py-4 font-semibold">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {lowStock.map((product) => (
                      <tr
                        key={product.id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-4 py-4 font-medium text-slate-800">
                          {product.name}
                        </td>

                        <td className="px-4 py-4 text-slate-500">
                          {product.sku}
                        </td>

                        <td className="px-4 py-4 font-semibold text-slate-900">
                          {product.quantity}
                        </td>

                        <td className="px-4 py-4">
                          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                            Low stock
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-400">
            Report calculated from the first 100 products returned by the
            products API. Inventory value is an estimate based on price
            multiplied by quantity.
          </p>
        </>
      )}
    </div>
  );
}

function ReportCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: string;
  description: string;
  icon: string;
  color: string;
}) {
  const colors: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{title}</p>

        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl font-bold ${colors[color]}`}
        >
          {icon}
        </span>
      </div>

      <p className="mt-5 break-words text-2xl font-bold text-slate-900">
        {value}
      </p>

      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function StockBar({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const percentage = total > 0 ? (count / total) * 100 : 0;

  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="text-slate-500">
          {count} ({percentage.toFixed(1)}%)
        </span>
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
