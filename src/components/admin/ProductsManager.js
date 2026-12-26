"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import {
  HiOutlinePencil,
  HiOutlinePlus,
  HiOutlineSearch,
  HiOutlineTrash,
} from "react-icons/hi";
import ProductForm from "@/components/admin/ProductForm";
import { formatPrice } from "@/data/products";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import {
  createProduct,
  deleteProduct,
  fetchProducts,
  setProductFeatured,
  setProductSoldOut,
  updateProduct,
} from "@/lib/products";

export default function ProductsManager({ refreshKey }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [canEdit, setCanEdit] = useState(true);
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState(null);
  // null = closed, {} = new product, a product = editing it
  const [formProduct, setFormProduct] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await supabaseAdmin.auth.getSession();
      setCanEdit(Boolean(data.session));
      setProducts(await fetchProducts());
    } catch (err) {
      setError(err?.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q)
    );
  }, [products, query]);

  const replaceProduct = (updated) =>
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

  const runToggle = async (product, action, message) => {
    setBusyId(product.id);
    try {
      replaceProduct(await action());
      toast.success(message);
    } catch (err) {
      toast.error(err?.message || "Could not update product");
    } finally {
      setBusyId(null);
    }
  };

  const toggleFeatured = (p) =>
    runToggle(
      p,
      () => setProductFeatured(p.id, !p.featured),
      p.featured ? `${p.name} removed from home page` : `${p.name} is on the home page`
    );

  const toggleSoldOut = (p) =>
    runToggle(
      p,
      () => setProductSoldOut(p.id, !p.soldOut),
      p.soldOut ? `${p.name} is back in stock` : `${p.name} marked as sold out`
    );

  const handleSave = async (values) => {
    if (formProduct.id) {
      replaceProduct(await updateProduct(formProduct.id, values));
      toast.success("Product updated");
    } else {
      const created = await createProduct(values);
      setProducts((prev) => [...prev, created]);
      toast.success("Product added");
    }
    setFormProduct(null);
  };

  const handleDelete = async (product) => {
    const { isConfirmed } = await Swal.fire({
      title: "Delete this product?",
      text: `${product.name} will be removed from the shop. This can't be undone. To hide it from sale only, mark it as sold out instead.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#014958",
      background: "#F7F2EA",
      color: "#0E1512",
    });
    if (!isConfirmed) return;

    setBusyId(product.id);
    try {
      await deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      toast.success("Product deleted");
    } catch (err) {
      toast.error(err?.message || "Could not delete product");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Total Products" value={products.length} />
        <Stat label="On Home Page" value={products.filter((p) => p.featured).length} />
        <Stat label="Sold Out" value={products.filter((p) => p.soldOut).length} />
      </div>

      {!canEdit && (
        <p className="mt-8 border border-gold/40 bg-gold-light/30 p-4 font-body text-sm text-teal-dark">
          Products are read-only because you signed in without a Supabase admin
          account. Create one as described in supabase/products.sql, then log
          out and sign in with it.
        </p>
      )}

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          onClick={() => setFormProduct({})}
          disabled={!canEdit || loading || Boolean(error)}
          className="btn-primary py-3 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <HiOutlinePlus className="h-4 w-4" />
          Add Product
        </button>
        <div className="relative w-full sm:w-72">
          <HiOutlineSearch className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-teal/50" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
            className="w-full border border-teal/20 bg-cream-light py-2.5 pl-11 pr-4 font-body text-sm outline-none focus:border-teal"
          />
        </div>
      </div>

      <div className="mt-8 overflow-x-auto border border-teal/10 bg-cream-light">
        {loading ? (
          <p className="p-16 text-center font-body text-sm text-ink/50">
            Loading products...
          </p>
        ) : error ? (
          <p className="p-16 text-center font-body text-sm text-red-500">
            Could not load products: {error}. Check that Supabase is running and
            that supabase/products.sql has been run.
          </p>
        ) : filtered.length === 0 ? (
          <p className="p-16 text-center font-body text-sm text-ink/50">
            No products found.
          </p>
        ) : (
          <table className="w-full min-w-[800px] border-collapse text-left">
            <thead>
              <tr className="border-b border-teal/10 bg-cream-dark/40">
                {["Product", "Price", "Home Page", "Availability", "Actions"].map((h) => (
                  <th
                    key={h}
                    className="whitespace-nowrap px-5 py-4 font-body text-[10px] uppercase tracking-widest2 text-teal-dark/70"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const disabled = !canEdit || busyId === p.id;
                return (
                  <tr
                    key={p.id}
                    className="border-b border-teal/5 font-body text-sm text-ink/80 hover:bg-cream-dark/20"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4">
                        <div className="relative h-16 w-12 shrink-0 overflow-hidden bg-cream-dark">
                          <Image
                            src={p.images.front}
                            alt=""
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-medium text-teal-dark">{p.name}</p>
                          <p className="line-clamp-1 text-xs text-ink/50">
                            {p.tagline}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      {formatPrice(p.price, p.currency)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <button
                        onClick={() => toggleFeatured(p)}
                        disabled={disabled}
                        aria-pressed={p.featured}
                        aria-label={`Show ${p.name} on home page`}
                        className={`border px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50 ${
                          p.featured
                            ? "border-gold/40 bg-gold-light/30 text-teal-dark"
                            : "border-teal/20 text-ink/60 hover:border-teal"
                        }`}
                      >
                        {p.featured ? "Featured" : "Not featured"}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <button
                        onClick={() => toggleSoldOut(p)}
                        disabled={disabled}
                        aria-pressed={p.soldOut}
                        aria-label={`Mark ${p.name} as sold out`}
                        className={`border px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50 ${
                          p.soldOut
                            ? "border-red-300 bg-red-50 text-red-600"
                            : "border-green-600/30 bg-green-50 text-green-700"
                        }`}
                      >
                        {p.soldOut ? "Sold out" : "In stock"}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex gap-5">
                        <button
                          onClick={() => setFormProduct(p)}
                          disabled={disabled}
                          aria-label={`Edit ${p.name}`}
                          className="flex items-center gap-1 text-xs text-teal hover:text-teal-dark disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <HiOutlinePencil className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(p)}
                          disabled={disabled}
                          aria-label={`Delete ${p.name}`}
                          className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <HiOutlineTrash className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {formProduct && (
        <ProductForm
          product={formProduct}
          onSave={handleSave}
          onClose={() => setFormProduct(null)}
        />
      )}
    </>
  );
}

function Stat({ label, value }) {
  return (
    <div className="border border-teal/10 bg-cream-light p-5">
      <p className="eyebrow text-[10px]">{label}</p>
      <p className="mt-2 font-display text-3xl text-teal-dark">{value}</p>
    </div>
  );
}
