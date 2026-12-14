"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import apiClient from "@/lib/api";
import { useSession } from "next-auth/react";
import { useWishlistStore } from "@/app/_zustand/wishlistStore";

type Saved = { id: string; slug: string; title: string; imageUrl: string; priceMinor: number };

export default function Wishlist() {
  const { data: session, status } = useSession();
  const [items, setItems] = useState<Saved[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const remove = useWishlistStore((state) => state.removeFromWishlist);
  useEffect(() => {
    if (!session?.user) return;
    let alive = true;
    apiClient.get("/api/storefront/v1/me/wishlist")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load your wishlist.");
        const data = await response.json();
        if (alive) setItems(data.items);
      })
      .catch((e: Error) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [session?.user]);
  if (status === "loading") return <p>Loading wishlist…</p>;
  if (!session?.user) return <Link className="btn btn-primary" href="/login?callbackUrl=%2Fwishlist">Sign in to your wishlist</Link>;
  if (loading) return <p>Loading wishlist…</p>;
  return <div className="space-y-3">
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!items.length && <p>Your wishlist is empty.</p>}
    {items.map((item) => <article className="flex flex-wrap items-center gap-4 rounded-lg border p-4" key={item.id}>
      <img className="h-16 w-16 object-contain" src={item.imageUrl} alt="" />
      <Link className="mr-auto font-semibold" href={`/product/${item.slug}`}>{item.title}</Link>
      <span>${(item.priceMinor / 100).toFixed(2)}</span>
      <button type="button" className="btn btn-sm" onClick={async () => {
        const response = await apiClient.delete(`/api/storefront/v1/me/wishlist/${item.id}`);
        if (!response.ok) return setError("Could not remove this item.");
        setItems((current) => current.filter((p) => p.id !== item.id));
        remove(item.id);
      }}>Remove</button>
    </article>)}
  </div>;
}
