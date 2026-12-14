"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { signOut, useSession } from "next-auth/react";
import { FiGrid, FiHeart, FiSearch, FiShoppingBag, FiUser } from "react-icons/fi";
import apiClient from "@/lib/api";
import type { StoreBrand } from "@/shared/branding.cjs";
import { useProductStore } from "@/app/_zustand/store";
import { useWishlistStore } from "@/app/_zustand/wishlistStore";
import NotificationBell from "./NotificationBell";

export default function Header({ brand }: { brand: StoreBrand }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const { setWishlist, wishQuantity } = useWishlistStore();
  const quantity = useProductStore((state) => state.allQuantity);
  const account = session?.user;
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    if (!account?.id) { setWishlist([]); return; }
    const controller = new AbortController();
    apiClient.get("/api/storefront/v1/me/wishlist", { signal: controller.signal }).then(async (response) => {
      if (!response.ok) return;
      const payload = await response.json();
      if (controller.signal.aborted) return;
      setWishlist(payload.items.map((item: {id: string; title: string; price: number; imageUrl: string; slug: string; available: boolean}) => ({
        id: item.id, title: item.title, price: item.price, image: item.imageUrl, slug: item.slug, stockAvailabillity: Number(item.available),
      })));
    }).catch(() => {});
    return () => controller.abort();
  }, [account?.id, setWishlist]);

  return <header className="store-header">
    <div className="store-header-inner store-width">
      <Link href="/" className="store-wordmark">
        {brand.logo ? <img src={brand.logo} alt="" width="38" height="38" /> : <span className="store-mark" aria-hidden="true">{brand.name.charAt(0)}</span>}
        <span>{brand.name}</span>
      </Link>
      {!isAdmin && <form action="/search" className="store-search">
        <label className="sr-only" htmlFor="store-search">Search products</label>
        <FiSearch aria-hidden="true" />
        <input id="store-search" type="search" name="search" placeholder={brand.searchPlaceholder} required />
        <button type="submit">Search</button>
      </form>}
      <nav className="store-actions" aria-label="Your shopping tools">
        {account && <NotificationBell />}
        {!isAdmin && <>
          <Link href="/wishlist" aria-label={`Wishlist, ${wishQuantity} saved items`}><FiHeart /><span>Wishlist</span></Link>
          <Link href="/cart" aria-label={`Cart, ${quantity} items`}><FiShoppingBag /><span>Cart</span>{quantity > 0 && <b>{quantity}</b>}</Link>
        </>}
        <Link href={account ? "/account" : "/login"} aria-label={account ? "My account" : "Sign in"}><FiUser /><span>{account ? "Account" : "Sign in"}</span></Link>
      </nav>
    </div>
    <nav className="store-nav store-width" aria-label="Store navigation">
      <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Home</Link>
      <Link href="/shop" aria-current={pathname.startsWith("/shop") ? "page" : undefined}><FiGrid /> Shop products</Link>
      {account && ["admin", "platform_owner"].includes(account.role) && <Link href="/admin">Store admin</Link>}
      {account?.role === "platform_owner" && <Link href="/admin/tenants">Manage stores</Link>}
      {account && <button type="button" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>}
    </nav>
  </header>;
}
