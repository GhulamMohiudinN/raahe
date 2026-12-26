import ProductsBrowser from "@/components/products/ProductsBrowser";
import { getStoreProducts } from "@/lib/products";

// Admin changes to products should show up straight away.
export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  return <ProductsBrowser products={await getStoreProducts()} />;
}
