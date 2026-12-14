import Link from "next/link";
import { FiArrowUpRight, FiCamera, FiGrid, FiHeadphones, FiMonitor, FiSmartphone, FiTablet, FiVolume2, FiWatch } from "react-icons/fi";
import { getStoreApi } from "@/lib/server-api";

const icons = { "smart-phones": FiSmartphone, "tablets": FiTablet, "computers": FiMonitor,
  "smart-watches": FiWatch, "cameras": FiCamera, "earbuds": FiHeadphones,
  "headphones": FiHeadphones, "speakers": FiVolume2 };

export default async function CategoryMenu() {
  const response = await getStoreApi("/api/storefront/v1/categories");
  const payload: {items?: {id: string; name: string}[]} = response.ok ? await response.json() : {};
  return <section id="categories" className="store-section">
    <div className="store-section-title"><h2 className="section-title">Browse categories</h2><Link href="/shop">View all products <FiArrowUpRight /></Link></div>
    {payload.items?.length ? <div className="category-tiles">{payload.items.map((item) => {
      const Icon = icons[item.name as keyof typeof icons] || FiGrid;
      const name = item.name.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
      return <Link key={item.id} href={`/shop/${encodeURIComponent(item.name)}`}>
        <span className="category-icon"><Icon /></span><span>{name}</span><FiArrowUpRight className="category-arrow" />
      </Link>;
    })}</div> : <p className="muted">There are no categories to browse yet.</p>}
  </section>;
}
