
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = "http://192.168.1.40:8000";

type Brand = {
  id: number;
  name: string;
};

const emptyForm = {
  name: "",
};

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  // Load brands
  const loadBrands = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/brands`);

      if (!response.ok) {
        throw new Error("Unable to load brands.");
      }

      const data = await response.json();

      setBrands(
        Array.isArray(data) ? data : (data.brands ?? [])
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
    loadBrands();
  }, [loadBrands]);

  // Search brands
  const filteredBrands = useMemo(() => {
    return brands.filter((brand) =>
      brand.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [brands, search]);

  // Open add form
  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  // Open edit form
  function openEditForm(brand: Brand) {
    setEditingId(brand.id);
    setForm({
      name: brand.name,
    });
    setShowForm(true);
  }

  // Save brand
  async function saveBrand(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
      };

      const response = await fetch(
        editingId
          ? `${API_URL}/brands/${editingId}`
          : `${API_URL}/brands`,
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Could not save brand.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await loadBrands();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Could not save brand."
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete brand
  async function deleteBrand(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this brand?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/brands/${id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Could not delete brand.");
      }

      await loadBrands();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Unable to connect to the server."
      );
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-indigo-600">
              Inventory workspace
            </p>

            <h1 className="mt-1 text-3xl font-bold text-slate-900">
              Brands
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage the brands associated with your products.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            + Add Brand
          </button>
        </div>

        {/* Statistics */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <StatCard
            label="Total brands"
            value={brands.length.toLocaleString()}
          />

          <StatCard
            label="Filtered brands"
            value={filteredBrands.length.toLocaleString()}
          />
        </div>

        {/* Brands Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                All Brands
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View and manage your brands.
              </p>
            </div>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brands..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:max-w-xs"
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-slate-500">
              Loading brands...
            </p>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="text-sm text-red-600">{error}</p>

              <button
                onClick={loadBrands}
                className="mt-3 text-sm font-semibold text-indigo-600"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-3 py-4">Brand</th>
                    <th className="px-3 py-4">Brand ID</th>
                    <th className="px-3 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredBrands.map((brand) => (
                    <tr
                      key={brand.id}
                      className="border-b border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600">
                            {brand.name.charAt(0).toUpperCase()}
                          </div>

                          <span className="font-semibold text-slate-800">
                            {brand.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-4 text-slate-500">
                        #{brand.id}
                      </td>

                      <td className="px-3 py-4 text-right">
                        <button
                          onClick={() => openEditForm(brand)}
                          className="mr-3 font-medium text-indigo-600 hover:text-indigo-800"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteBrand(brand.id)}
                          className="font-medium text-red-500 hover:text-red-700"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredBrands.length === 0 && (
                <p className="py-12 text-center text-slate-500">
                  No brands found.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Add / Edit Modal */}
        {showForm && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4">
            <form
              onSubmit={saveBrand}
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {editingId ? "Edit brand" : "Add new brand"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Enter your brand details below.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-2xl text-slate-400 hover:text-slate-700"
                >
                  ×
                </button>
              </div>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Brand name
                </span>

                <input
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ name: e.target.value })
                  }
                  placeholder="Enter brand name"
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </label>

              <div className="mt-7 flex flex-col-reverse justify-end gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Brand"
                      : "Save Brand"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}

// Statistics Card
function StatCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}
