import { supabase } from "@/lib/supabaseClient";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { products as fallbackProducts } from "@/data/products";

const IMAGE_BUCKET = "product-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function fromRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline || "",
    description: row.description || "",
    price: row.price,
    currency: row.currency || "PKR",
    size: row.size || "",
    notes: {
      top: row.notes_top || [],
      heart: row.notes_heart || [],
      base: row.notes_base || [],
    },
    images: {
      front: row.image_front,
      back: row.image_back || row.image_front,
    },
    featured: row.featured,
    soldOut: row.sold_out,
  };
}

function toRow(product) {
  return {
    name: product.name,
    tagline: product.tagline,
    description: product.description,
    price: product.price,
    size: product.size,
    notes_top: product.notes.top,
    notes_heart: product.notes.heart,
    notes_base: product.notes.base,
    image_front: product.images.front,
    image_back: product.images.back || null,
    featured: product.featured,
    sold_out: product.soldOut,
  };
}

/** Fetches every product from Supabase, oldest first. Throws on failure. */
export async function fetchProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    // Fail fast so an unreachable database doesn't slow every page down.
    .retry(false)
    .abortSignal(AbortSignal.timeout(6000));

  if (error) throw error;
  return data.map(fromRow);
}

/**
 * Products for the storefront pages. Falls back to the built-in catalogue so
 * the shop still renders if the products table is missing or unreachable.
 */
export async function getStoreProducts() {
  try {
    return await fetchProducts();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("Using the built-in product catalogue:", err?.message);
    return fallbackProducts;
  }
}

function slugify(name) {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "fragrance";
}

/** Creates a product, adding a suffix if its web address is already taken. */
export async function createProduct(product) {
  const base = slugify(product.name);
  const row = toRow(product);

  let result = await supabaseAdmin
    .from("products")
    .insert({ ...row, slug: base })
    .select()
    .single();

  if (result.error?.code === "23505") {
    const suffix = Math.random().toString(36).slice(2, 7);
    result = await supabaseAdmin
      .from("products")
      .insert({ ...row, slug: `${base}-${suffix}` })
      .select()
      .single();
  }

  if (result.error) throw result.error;
  return fromRow(result.data);
}

async function updateRow(id, changes) {
  const { data, error } = await supabaseAdmin
    .from("products")
    .update(changes)
    .eq("id", id)
    .select();

  if (error) throw error;
  // Row Level Security filters rows silently instead of returning an error.
  if (data.length === 0) {
    throw new Error("Product was not changed. Sign in again and retry.");
  }
  return fromRow(data[0]);
}

/** Saves a full edit. The slug never changes, so links and reviews survive. */
export function updateProduct(id, product) {
  return updateRow(id, toRow(product));
}

export function setProductFeatured(id, featured) {
  return updateRow(id, { featured });
}

export function setProductSoldOut(id, soldOut) {
  return updateRow(id, { sold_out: soldOut });
}

export async function deleteProduct(id) {
  const { data, error } = await supabaseAdmin
    .from("products")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw error;
  if (data.length === 0) {
    throw new Error("Product was not deleted. Sign in again and retry.");
  }
}

/** Uploads a product photo and returns its public URL. */
export async function uploadProductImage(file) {
  const extension = IMAGE_EXTENSIONS[file.type];
  if (!extension) throw new Error("Use a JPG, PNG or WebP image");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Image must be under 5 MB");

  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
  const bucket = supabaseAdmin.storage.from(IMAGE_BUCKET);
  const { error } = await bucket.upload(path, file, { contentType: file.type });
  if (error) throw error;

  return bucket.getPublicUrl(path).data.publicUrl;
}
