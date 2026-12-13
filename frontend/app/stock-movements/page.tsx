
"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL = "http://192.168.1.40:8000";

type Variant = {
  id: number;
  product_id: number;
  variant_name: string;
  sku: string;
  price: number;
  quantity: number;
};

type Movement = {
  id: number;
  variant_id: number;
  movement_type: string;
  quantity: number;
  note?: string | null;
  created_at: string;
};

function normalizeType(type: string) {
  const value = type.toUpperCase().replace(/[-\s]/g, "_");

  if (["IN", "STOCK_IN", "RECEIPT", "INCREASE"].includes(value)) {
    return "IN";
  }

  if (["OUT", "STOCK_OUT", "ISSUE", "DECREASE"].includes(value)) {
    return "OUT";
  }

  return value;
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function StockMovementsPage() {
  const [variants, setVariants] = useState<Variant[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [movements, setMovements] = useState<Movement[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [loadingVariants, setLoadingVariants] = useState(true);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [error, setError] = useState("");

  // Load all available variants
  async function fetchVariants() {
    try {
      setLoadingVariants(true);
      setError("");

      const response = await fetch(`${API_URL}/variants`);

      if (!response.ok) {
        throw new Error(`Unable to load variants (${response.status})`);
      }

      const data = await response.json();

      const list: Variant[] = Array.isArray(data)
        ? data
        : data.variants || [];

      setVariants(list);

      // Automatically select the first variant
      if (list.length > 0) {
        setSelectedVariantId((current) =>
          current || String(list[0].id)
        );
      } else {
        setSelectedVariantId("");
        setMovements([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load variants."
      );
    } finally {
      setLoadingVariants(false);
    }
  }

  // Load movement history for the selected variant
  async function fetchMovements(variantId: string) {
    if (!variantId) {
      setMovements([]);
      return;
    }

    try {
      setLoadingMovements(true);
      setError("");
      setMovements([]);

      const response = await fetch(
        `${API_URL}/variants/${variantId}/movements`
      );

      if (!response.ok) {
        throw new Error(
          `Unable to load movements (${response.status})`
        );
      }

      const data = await response.json();

      setMovements(Array.isArray(data) ? data : data.movements || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load stock movements."
      );
    } finally {
      setLoadingMovements(false);
    }
  }

  useEffect(() => {
    fetchVariants();
  }, []);

  useEffect(() => {
    if (selectedVariantId) {
      fetchMovements(selectedVariantId);
    }
  }, [selectedVariantId]);

  const selectedVariant = variants.find(
    (variant) => String(variant.id) === selectedVariantId
  );

  const stockIn = movements
    .filter((item) => normalizeType(item.movement_type) === "IN")
    .reduce((sum, item) => sum + item.quantity, 0);

  const stockOut = movements
    .filter((item) => normalizeType(item.movement_type) === "OUT")
    .reduce((sum, item) => sum + item.quantity, 0);

  const filteredMovements = useMemo(() => {
    return movements.filter((item) => {
      const type = normalizeType(item.movement_type);

      const matchesFilter =
        filter === "ALL" || type === filter;

      const matchesSearch =
        item.note?.toLowerCase().includes(search.toLowerCase()) ||
        item.movement_type.toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [movements, filter, search]);

  async function refreshMovements() {
    if (selectedVariantId) {
      await fetchMovements(selectedVariantId);
    } else {
      await fetchVariants();
    }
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
            Stock Movements
          </h1>

          <p className="mt-2 text-slate-500">
            Track stock additions and deductions for each variant.
          </p>
        </div>

        <button
          onClick={refreshMovements}
          disabled={loadingMovements || loadingVariants}
          className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          ↻ Refresh movements
        </button>
      </div>

      {/* Variant selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Select product variant
        </label>

        <select
          value={selectedVariantId}
          onChange={(e) => setSelectedVariantId(e.target.value)}
          disabled={loadingVariants || variants.length === 0}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        >
          {loadingVariants && <option value="">Loading variants...</option>}

          {!loadingVariants && variants.length === 0 && (
            <option value="">No variants available</option>
          )}

          {variants.map((variant) => (
            <option key={variant.id} value={variant.id}>
              {variant.variant_name} — {variant.sku}
            </option>
          ))}
        </select>

        {selectedVariant && (
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
            <span>
              SKU: <strong className="text-slate-800">{selectedVariant.sku}</strong>
            </span>
            <span>
              Current quantity:{" "}
              <strong className="text-slate-800">
                {selectedVariant.quantity}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total movements" value={movements.length} icon="↕" />

        <StatCard
          title="Stock in"
          value={stockIn}
          icon="↓"
          color="green"
        />

        <StatCard
          title="Stock out"
          value={stockOut}
          icon="↑"
          color="red"
        />

        <StatCard
          title="Net movement"
          value={stockIn - stockOut}
          icon="⇄"
          color="blue"
        />
      </div>

      {/* Movement history */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Movement History
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {selectedVariant
              ? `Movement records for ${selectedVariant.variant_name}.`
              : "Select a variant to view its movement history."}
          </p>
        </div>

        {/* Search and filter */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search movement reason or type..."
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:max-w-md"
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-indigo-500"
          >
            <option value="ALL">All movements</option>
            <option value="IN">Stock in</option>
            <option value="OUT">Stock out</option>
          </select>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={refreshMovements}
              className="mt-2 font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Try again
            </button>
          </div>
        )}

        {/* Loading */}
        {!error && loadingVariants && (
          <div className="py-16 text-center text-slate-500">
            Loading variants...
          </div>
        )}

        {!error && !loadingVariants && loadingMovements && (
          <div className="py-16 text-center text-slate-500">
            Loading movement history...
          </div>
        )}

        {/* Empty states */}
        {!error &&
          !loadingVariants &&
          !loadingMovements &&
          variants.length === 0 && (
            <div className="py-16 text-center text-slate-500">
              No product variants found.
            </div>
          )}

        {!error &&
          !loadingVariants &&
          !loadingMovements &&
          variants.length > 0 &&
          filteredMovements.length === 0 && (
            <div className="py-16 text-center">
              <p className="font-medium text-slate-700">
                No movements found.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                There are no matching movement records for this variant.
              </p>
            </div>
          )}

        {/* Movement table */}
        {!error &&
          !loadingVariants &&
          !loadingMovements &&
          filteredMovements.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-sm text-slate-500">
                    <th className="px-4 py-4 font-semibold">Movement ID</th>
                    <th className="px-4 py-4 font-semibold">Type</th>
                    <th className="px-4 py-4 font-semibold">Quantity</th>
                    <th className="px-4 py-4 font-semibold">Reason / Note</th>
                    <th className="px-4 py-4 font-semibold">Date</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredMovements.map((movement) => {
                    const type = normalizeType(movement.movement_type);
                    const isIn = type === "IN";

                    return (
                      <tr
                        key={movement.id}
                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                      >
                        <td className="px-4 py-4 font-medium text-slate-900">
                          #{movement.id}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              isIn
                                ? "bg-green-50 text-green-700"
                                : type === "OUT"
                                ? "bg-red-50 text-red-700"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {movement.movement_type}
                          </span>
                        </td>

                        <td className="px-4 py-4 font-semibold text-slate-900">
                          {isIn ? "+" : type === "OUT" ? "-" : ""}
                          {movement.quantity}
                        </td>

                        <td className="px-4 py-4 text-slate-600">
                          {movement.note || "—"}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-500">
                          {formatDate(movement.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </div>

      <p className="text-sm text-slate-400">
        Movement records are displayed for the selected product variant.
      </p>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color = "indigo",
}: {
  title: string;
  value: number;
  icon: string;
  color?: string;
}) {
  const colors: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>

        <span
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${colors[color]}`}
        >
          {icon}
        </span>
      </div>

      <p className="mt-5 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
