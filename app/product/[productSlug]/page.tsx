import Link from "next/link";
import { notFound } from "next/navigation";
import ProductTabs from "@/components/ProductTabs";
import SingleProductDynamicFields from "@/components/SingleProductDynamicFields";
import SaveProduct from "@/components/SaveProduct";
import Recommendations from "@/components/Recommendations";
import ProductGallery from "@/components/ProductGallery";
import { getStoreApi } from "@/lib/server-api";

export default async function ProductPage({ params }: { params: Promise<{ productSlug: string }> }) {
  const { productSlug } = await params;
  const response = await getStoreApi(`/api/slugs/${encodeURIComponent(productSlug)}`);
  if (!response.ok) notFound();
  const product = await response.json();
  const imageResponse = await getStoreApi(`/api/images/${encodeURIComponent(product.id)}`);
  const images: { image: string }[] = imageResponse.ok ? await imageResponse.json() : [];
  const gallery = [...new Set([product.mainImage, ...images.map(({ image }) => image)].filter(Boolean).map((image: string) => `/${image}`))];
  const available = product.stockQuantity !== 0 && Boolean(product.inStock);
  return <main className="store-width product-page">
    <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link href="/shop">Shop products</Link><span aria-hidden="true">/</span><span>{product.title}</span></nav>
    <div className="product-detail-grid">
      <ProductGallery photos={gallery} title={product.title} />
      <section className="product-detail-info">
        {product.manufacturer && <p className="muted">{product.manufacturer}</p>}
        <h1>{product.title}</h1>
        <p className="product-price">{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(product.price)}</p>
        <p className="product-stock">{available ? "In stock" : "Out of stock"}</p>
        <SingleProductDynamicFields product={{ ...product, inStock: Number(available) }} />
        <SaveProduct product={product} />
      </section>
    </div>
    <div className="product-description"><ProductTabs product={product} /></div>
    <Recommendations productId={product.id} />
  </main>;
}
