"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import toast from "react-hot-toast";
import apiClient from "@/lib/api";
import { useWishlistStore } from "@/app/_zustand/wishlistStore";

export default function SaveProduct({ product }: { product: Product }) {
  const { data: session } = useSession();
  const { wishlist, setWishlist } = useWishlistStore();
  const [busy, setBusy] = useState(false);
  const saved = wishlist.some((p) => p.id === product.id);
  if (!session?.user) return <Link className="btn btn-outline" href={`/login?callbackUrl=${encodeURIComponent("/product/" + product.slug)}`}>Sign in to save</Link>;
  return <button className="btn btn-outline" type="button" disabled={busy} onClick={async () => {
    setBusy(true);
    try {
      const response = await apiClient.request(`/api/storefront/v1/me/wishlist/${product.id}`, { method: saved ? "DELETE" : "PUT" });
      if (!response.ok) throw new Error();
      setWishlist(saved ? wishlist.filter((p) => p.id !== product.id) : [...wishlist, {
        id: product.id, title: product.title, price: product.price, image: product.mainImage,
        slug: product.slug, stockAvailabillity: product.inStock,
      }]);
    } catch {
      toast.error("Could not update your wishlist.");
    } finally {
      setBusy(false);
    }
  }}>{saved ? "Remove from wishlist" : "Save to wishlist"}</button>;
}
