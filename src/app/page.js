import Hero from "@/components/home/Hero";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import BrandStory from "@/components/home/BrandStory";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import Testimonials from "@/components/home/Testimonials";
import { getStoreProducts } from "@/lib/products";

// Admin changes to products should show up straight away.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getStoreProducts();

  return (
    <>
      <Hero />
      <FeaturedProducts products={products.filter((p) => p.featured)} />
      <BrandStory />
      <WhyChooseUs />
      <Testimonials />
    </>
  );
}
