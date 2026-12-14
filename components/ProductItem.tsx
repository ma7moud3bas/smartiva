import Link from "next/link";

export default function ProductItem({ product }: { product: Product; color?: string }) {
  const title = product.title;
  const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(product.price);
  return <Link href={`/product/${encodeURIComponent(product.slug)}`} className="store-product">
    <div className="store-product-image"><img src={product.mainImage ? `/${product.mainImage}` : "/product_placeholder.jpg"} alt="" loading="lazy" /></div>
    <div className="store-product-copy">
      {product.manufacturer && <p>{product.manufacturer}</p>}
      <h3>{title}</h3>
      <div className="store-product-bottom"><strong>{price}</strong><span>{product.inStock ? "In stock" : "Out of stock"}</span></div>
    </div>
  </Link>;
}
