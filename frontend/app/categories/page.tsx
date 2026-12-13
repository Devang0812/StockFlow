
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = "http://192.168.1.40:8000";

type Category = {
  id: number;
  name: string;
  description?: string | null;
  product_count?: number;
};

const emptyForm = {
  name: "",
  description: "",
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  // Load categories
  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/categories`);

      if (!response.ok) {
        throw new Error("Unable to load categories.");
      }

      const data = await response.json();

      setCategories(
        Array.isArray(data) ? data : (data.categories ?? [])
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
    loadCategories();
  }, [loadCategories]);

  // Search categories
  const filteredCategories = useMemo(() => {
    return categories.filter((category) =>
      category.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [categories, search]);

  // Open add form
  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  // Open edit form
  function openEditForm(category: Category) {
    setEditingId(category.id);

    setForm({
      name: category.name,
      description: category.description ?? "",
    });

    setShowForm(true);
  }

  // Save category
  async function saveCategory(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
      };

      const response = await fetch(
        editingId
          ? `${API_URL}/categories/${editingId}`
          : `${API_URL}/categories`,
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
        throw new Error(message || "Could not save category.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await loadCategories();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Could not save category."
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete category
  async function deleteCategory(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this category?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/categories/${id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Could not delete category.");
      }

      await loadCategories();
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
              Categories
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Organize your products into meaningful categories.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            + Add Category
          </button>
        </div>

        {/* Statistics */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <StatCard
            label="Total categories"
            value={categories.length.toLocaleString()}
          />

          <StatCard
            label="Products assigned"
            value={categories
              .reduce(
                (sum, category) =>
                  sum + (category.product_count ?? 0),
                0
              )
              .toLocaleString()}
          />
        </div>

        {/* Categories Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                All Categories
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage your product categories.
              </p>
            </div>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:max-w-xs"
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-slate-500">
              Loading categories...
            </p>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="text-sm text-red-600">{error}</p>

              <button
                onClick={loadCategories}
                className="mt-3 text-sm font-semibold text-indigo-600"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-3 py-4">Category</th>
                    <th className="px-3 py-4">Description</th>
                    <th className="px-3 py-4">Products</th>
                    <th className="px-3 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCategories.map((category) => (
                    <tr
                      key={category.id}
                      className="border-b border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600">
                            {category.name.charAt(0).toUpperCase()}
                          </div>

                          <span className="font-semibold text-slate-800">
                            {category.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-4 text-slate-500">
                        {category.description || "—"}
                      </td>

                      <td className="px-3 py-4">
                        <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          {category.product_count ?? "—"}
                        </span>
                      </td>

                      <td className="px-3 py-4 text-right">
                        <button
                          onClick={() => openEditForm(category)}
                          className="mr-3 font-medium text-indigo-600 hover:text-indigo-800"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteCategory(category.id)}
                          className="font-medium text-red-500 hover:text-red-700"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredCategories.length === 0 && (
                <p className="py-12 text-center text-slate-500">
                  No categories found.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Add / Edit Modal */}
        {showForm && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4">
            <form
              onSubmit={saveCategory}
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {editingId
                      ? "Edit category"
                      : "Add new category"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Enter your category details below.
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

              <div className="space-y-4">
                <FormField
                  label="Category name"
                  value={form.name}
                  onChange={(value) =>
                    setForm({ ...form, name: value })
                  }
                  required
                />

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">
                    Description
                  </span>

                  <textarea
                    value={form.description}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        description: e.target.value,
                      })
                    }
                    placeholder="Describe this category..."
                    rows={4}
                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>
              </div>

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
                      ? "Update Category"
                      : "Save Category"}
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

// Form Field
function FormField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">
        {label}
      </span>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={`Enter ${label.toLowerCase()}`}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />
    </label>
  );
}
