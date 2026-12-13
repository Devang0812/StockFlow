
"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL = "http://192.168.1.40:8000";

type Product = {
  id: number;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  category_id?: number | null;
  brand_id?: number | null;
};

const emptyForm = {
  name: "",
  sku: "",
  price: "",
  quantity: "",
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadProducts() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/products?page=1&limit=100`);

      if (!response.ok) {
        throw new Error("Unable to load products.");
      }

      const data = await response.json();
      setProducts(Array.isArray(data) ? data : data.products ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.sku.toLowerCase().includes(search.toLowerCase());

      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "low" && product.quantity > 0 && product.quantity <= 5) ||
        (stockFilter === "out" && product.quantity === 0) ||
        (stockFilter === "available" && product.quantity > 5);

      return matchesSearch && matchesStock;
    });
  }, [products, search, stockFilter]);

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      sku: product.sku,
      price: String(product.price),
      quantity: String(product.quantity),
    });
    setShowForm(true);
  }

  async function saveProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setSaving(true);

      const payload = {
        name: form.name,
        sku: form.sku,
        price: Number(form.price),
        quantity: Number(form.quantity),
      };

      const response = await fetch(
        editingId
          ? `${API_URL}/products/${editingId}`
          : `${API_URL}/products`,
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Could not save product.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadProducts();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not save product.");
    } finally {
      setSaving(false);
    }
  }

 

async function deleteProduct(id: number) {
  if (!window.confirm("Are you sure you want to delete this product?")) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/products/${id}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Could not delete product.");
    }

    alert("Product deleted successfully!");
    await loadProducts();

  } catch (err) {
    alert(
      err instanceof Error
        ? err.message
        : "Unable to connect to the server."
    );
  }
}



  const totalValue = products.reduce(
    (sum, product) => sum + product.price * product.quantity,
    0
  );

  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-8">
    
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-indigo-600">Inventory workspace</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">Products</h1>
            <p className="mt-2 text-sm text-slate-500">
              Manage your products, prices and available stock.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            + Add Product
          </button>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Total products" value={products.length.toLocaleString()} />
          <StatCard
            label="Low stock"
            value={products.filter((p) => p.quantity > 0 && p.quantity <= 5).length.toString()}
          />
          <StatCard
            label="Inventory value"
            value={`₹${totalValue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
          />
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-3 md:flex-row">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name or SKU..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />

            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="all">All stock</option>
              <option value="available">Available</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </select>
          </div>

          {loading ? (
            <p className="py-12 text-center text-slate-500">Loading products...</p>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="text-sm text-red-600">{error}</p>
              <button onClick={loadProducts} className="mt-3 text-sm font-semibold text-indigo-600">
                Try again
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-3 py-4">Product</th>
                    <th className="px-3 py-4">SKU</th>
                    <th className="px-3 py-4">Price</th>
                    <th className="px-3 py-4">Quantity</th>
                    <th className="px-3 py-4">Status</th>
                    <th className="px-3 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-3 py-4 font-semibold text-slate-800">{product.name}</td>
                      <td className="px-3 py-4 text-slate-500">{product.sku}</td>
                      <td className="px-3 py-4 text-slate-700">
                        ₹{Number(product.price).toLocaleString("en-IN")}
                      </td>
                      <td className="px-3 py-4 text-slate-700">{product.quantity}</td>
                      <td className="px-3 py-4">
                        <StockStatus quantity={product.quantity} />
                      </td>
                      <td className="px-3 py-4 text-right">
                        <button
                          onClick={() => openEditForm(product)}
                          className="mr-3 font-medium text-indigo-600 hover:text-indigo-800"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteProduct(product.id)}
                          className="font-medium text-red-500 hover:text-red-700"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredProducts.length === 0 && (
                <p className="py-12 text-center text-slate-500">No products found.</p>
              )}
            </div>
          )}
        </section>

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
            <form
              onSubmit={saveProduct}
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">
                  {editingId ? "Edit product" : "Add new product"}
                </h2>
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
                  label="Product name"
                  value={form.name}
                  onChange={(value) => setForm({ ...form, name: value })}
                  required
                />
                <FormField
                  label="SKU"
                  value={form.sku}
                  onChange={(value) => setForm({ ...form, sku: value })}
                  required
                />
                <FormField
                  label="Price (₹)"
                  type="number"
                  value={form.price}
                  onChange={(value) => setForm({ ...form, price: value })}
                  required
                />
                <FormField
                  label="Quantity"
                  type="number"
                  value={form.quantity}
                  onChange={(value) => setForm({ ...form, quantity: value })}
                  required
                />
              </div>

              <div className="mt-7 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingId ? "Update product" : "Save product"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function StockStatus({ quantity }: { quantity: number }) {
  const styles =
    quantity === 0
      ? "bg-red-50 text-red-600"
      : quantity <= 5
      ? "bg-amber-50 text-amber-700"
      : "bg-emerald-50 text-emerald-700";

  const label = quantity === 0 ? "Out of stock" : quantity <= 5 ? "Low stock" : "In stock";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles}`}>
      {label}
    </span>
  );
}

function FormField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        min={type === "number" ? 0 : undefined}
        step={label.startsWith("Price") ? "0.01" : "1"}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />
    </label>
  );
}
