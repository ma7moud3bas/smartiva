import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import { webSession } from "@/lib/web-session";
import { resolveBrand } from "@/shared/branding.cjs";
import CategoryMenu from "@/components/CategoryMenu";
import Recommendations from "@/components/Recommendations";

export default async function Home() {
  const { tenant } = await webSession();
  const brand = resolveBrand(tenant);
  return <main className="store-home store-width">
    <section className={`store-hero${brand.heroImage ? "" : " store-hero-simple"}`}>
      <div className="store-hero-copy">
        {brand.tagline && <p className="hero-tagline">{brand.tagline}</p>}
        <h1>{brand.heroTitle}</h1>
        <p>{brand.heroDescription}</p>
        <div className="store-hero-links">
          <Link className="store-button store-button-light" href="/shop">Shop products <FiArrowRight /></Link>
          <Link className="store-button store-button-ghost" href="#categories">Browse categories</Link>
        </div>
      </div>
      {brand.heroImage && <div className="store-hero-visual"><img src={brand.heroImage} alt="" fetchPriority="high" /></div>}
    </section>
    <CategoryMenu />
    <Recommendations />
  </main>;
}
