import Link from "next/link";
import type { StoreBrand } from "@/shared/branding.cjs";

export default function Footer({ brand }: { brand: StoreBrand }) {
  return <footer className="store-footer">
    <div className="store-width">
      <div><Link href="/" className="store-wordmark">{brand.name}</Link>{brand.tagline && <p className="muted">{brand.tagline}</p>}</div>
      <nav aria-label="Footer navigation">
        <Link href="/shop">Shop products</Link><Link href="/wishlist">Wishlist</Link>
        <Link href="/account">My account</Link>
        {brand.supportEmail && <a href={`mailto:${brand.supportEmail}`}>Contact support</a>}
      </nav>
    </div>
  </footer>;
}
