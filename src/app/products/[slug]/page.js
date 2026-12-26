import { notFound } from "next/navigation";
import { cache } from "react";
import { getStoreProducts } from "@/lib/products";
import ProductDetailClient from "@/components/product/ProductDetailClient";

// Admin changes to products should show up straight away.
export const dynamic = "force-dynamic";

// Shared by the metadata and the page so each visit loads products once.
const loadProducts = cache(getStoreProducts);

export async function generateMetadata({ params }) {
  const products = await loadProducts();
  const product = products.find((p) => p.slug === params.slug);
  if (!product) return { title: "Fragrance Not Found | RAAHE FRAGRANCES" };

  return {
    title: `${product.name} | RAAHE FRAGRANCES`,
    description: product.description,
    openGraph: {
      title: `${product.name} | RAAHE FRAGRANCES`,
      description: product.tagline,
    },
  };
}

export default async function ProductDetailPage({ params }) {
  const products = await loadProducts();
  const product = products.find((p) => p.slug === params.slug);
  if (!product) notFound();

  const relatedProducts = products
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <ProductDetailClient product={product} relatedProducts={relatedProducts} />
  );
}
