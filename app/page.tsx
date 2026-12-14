import { Hero, IntroducingSection } from "@/components";
import CategoryMenu from "@/components/CategoryMenu";
import ProductsSection from "@/components/ProductsSection";
import Recommendations from "@/components/Recommendations";

export default function Home() {
  return (
    <>
    <Hero />
    <IntroducingSection />
    <CategoryMenu />
    <Recommendations />
    <ProductsSection />
    </>
  );
}
