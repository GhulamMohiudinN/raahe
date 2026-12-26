"use client";

import { useState } from "react";
import Image from "next/image";
import toast from "react-hot-toast";
import { HiX } from "react-icons/hi";
import { uploadProductImage } from "@/lib/products";

const inputClass =
  "w-full border border-teal/20 bg-transparent px-4 py-3 font-body text-sm text-ink outline-none transition-colors focus:border-teal";

const splitNotes = (text) => [
  ...new Set(
    text
      .split(",")
      .map((note) => note.trim())
      .filter(Boolean)
  ),
];

export default function ProductForm({ product, onSave, onClose }) {
  const isEditing = Boolean(product.id);
  const [form, setForm] = useState({
    name: product.name || "",
    tagline: product.tagline || "",
    price: product.price ? String(product.price) : "",
    size: product.size ?? "50ml EXTRAIT DE PARFUM",
    description: product.description || "",
    top: (product.notes?.top || []).join(", "),
    heart: (product.notes?.heart || []).join(", "),
    base: (product.notes?.base || []).join(", "),
    front: product.images?.front || "",
    // The storefront reuses the front photo when there is no back photo.
    back:
      product.images && product.images.back !== product.images.front
        ? product.images.back
        : "",
    featured: product.featured || false,
    soldOut: product.soldOut || false,
  });
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(null);
  const [saving, setSaving] = useState(false);

  const setField = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const handleUpload = async (name, file) => {
    if (!file) return;
    setUploading(name);
    try {
      setField(name, await uploadProductImage(file));
    } catch (err) {
      toast.error(err?.message || "Could not upload image");
    } finally {
      setUploading(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const price = Number(form.price);
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "Name is required";
    if (!Number.isInteger(price) || price <= 0 || price > 10000000) {
      newErrors.price = "Enter a whole price above 0";
    }
    if (!form.front) newErrors.front = "A front photo is required";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: form.name.trim(),
        tagline: form.tagline.trim(),
        description: form.description.trim(),
        price,
        size: form.size.trim(),
        notes: {
          top: splitNotes(form.top),
          heart: splitNotes(form.heart),
          base: splitNotes(form.base),
        },
        images: { front: form.front, back: form.back },
        featured: form.featured,
        soldOut: form.soldOut,
      });
    } catch (err) {
      toast.error(err?.message || "Could not save product");
      setSaving(false);
    }
  };

  const busy = saving || Boolean(uploading);

  const field = (name, label, props = {}) => (
    <div>
      <label htmlFor={`product-${name}`} className="eyebrow mb-2 block text-[10px]">
        {label}
      </label>
      <input
        id={`product-${name}`}
        value={form[name]}
        onChange={(e) => setField(name, e.target.value)}
        className={inputClass}
        {...props}
      />
      {errors[name] && (
        <p className="mt-1 font-body text-xs text-red-500">{errors[name]}</p>
      )}
    </div>
  );

  const photo = (name, label) => (
    <div>
      <p className="eyebrow mb-2 text-[10px]">{label}</p>
      <div className="flex items-center gap-4">
        <div className="relative h-28 w-20 shrink-0 overflow-hidden border border-teal/10 bg-cream-dark">
          {form[name] && (
            <Image src={form[name]} alt={label} fill sizes="80px" className="object-cover" />
          )}
        </div>
        <div className="min-w-0 space-y-2">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label={label}
            disabled={busy}
            onChange={(e) => {
              handleUpload(name, e.target.files[0]);
              e.target.value = "";
            }}
            className="w-full font-body text-xs text-ink/60 file:mr-3 file:border file:border-solid file:border-teal/20 file:bg-transparent file:px-3 file:py-2 file:text-xs file:text-teal"
          />
          <p className="font-body text-xs text-ink/50">
            {uploading === name ? "Uploading..." : "JPG, PNG or WebP, up to 5 MB"}
          </p>
          {name === "back" && form.back && (
            <button
              type="button"
              onClick={() => setField("back", "")}
              className="font-body text-xs text-red-500 hover:text-red-700"
            >
              Remove back photo
            </button>
          )}
        </div>
      </div>
      {errors[name] && (
        <p className="mt-1 font-body text-xs text-red-500">{errors[name]}</p>
      )}
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-teal-dark/60 p-4"
    >
      <div
        data-lenis-prevent
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto border border-gold/30 bg-cream-light p-6 shadow-soft sm:p-10"
      >
        <div className="mb-8 flex items-start justify-between">
          <div>
            <p className="eyebrow mb-2">Products</p>
            <h2 id="product-form-title" className="heading-serif text-3xl">
              {isEditing ? `Edit ${product.name}` : "Add Product"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close product form"
            className="text-teal/60 hover:text-teal"
          >
            <HiX className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {field("name", "Name", { maxLength: 80, autoFocus: true })}
            {field("price", "Price (PKR)", { type: "number", min: 1, step: 1 })}
            {field("tagline", "Tagline", { maxLength: 160 })}
            {field("size", "Size", { maxLength: 80 })}
          </div>

          <div>
            <label htmlFor="product-description" className="eyebrow mb-2 block text-[10px]">
              Description
            </label>
            <textarea
              id="product-description"
              rows={4}
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              className={`${inputClass} resize-y`}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {field("top", "Top Notes", { placeholder: "Bergamot, Lemon" })}
            {field("heart", "Heart Notes", { placeholder: "Rose, Jasmine" })}
            {field("base", "Base Notes", { placeholder: "Musk, Amber" })}
          </div>
          <p className="!mt-2 font-body text-xs text-ink/50">
            Separate notes with commas.
          </p>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {photo("front", "Front Photo")}
            {photo("back", "Back Photo (optional)")}
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-3 border-y border-teal/10 py-5 font-body text-sm text-ink/80">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setField("featured", e.target.checked)}
                className="h-4 w-4 accent-teal"
              />
              Feature on home page
            </label>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={form.soldOut}
                onChange={(e) => setField("soldOut", e.target.checked)}
                className="h-4 w-4 accent-teal"
              />
              Sold out
            </label>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} disabled={busy} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
