"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import apiClient from "@/lib/api";

type Result = { id: string; title: string; slug: string; imageUrl: string; priceMinor: number };

export default function Recommendations({ productId }: { productId?: string }) {
  const [state, setState] = useState<{ items: Result[]; heading: string }>({ items: [], heading: "" });
  useEffect(() => {
    const key = "smartiva-recent";
    let recent: string[] = [];
    try { recent = JSON.parse(localStorage.getItem(key) || "[]"); } catch { }
    const seeds = productId ? [productId] : recent;
    if (productId) localStorage.setItem(key, JSON.stringify([productId, ...recent.filter((id) => id !== productId)].slice(0, 5)));
    const controller = new AbortController();
    apiClient.get(`/api/storefront/v1/recommendations?seeds=${encodeURIComponent(seeds.join(","))}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = await response.json();
        setState({ items: payload.items, heading: productId ? "Similar products" : seeds.length ? "Recommended for you" : "Featured picks" });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [productId]);
  if (!state.items.length) return null;
  return <section className="store-section store-recommendations">
    <h2 className="section-title">{state.heading}</h2>
    <div className="recommendation-grid">
      {state.items.map((item) => <Link href={`/product/${item.slug}`} key={item.id} className="store-product">
        <div className="store-product-image"><img src={item.imageUrl} alt="" loading="lazy" /></div><div className="store-product-copy">
        <h3>{item.title}</h3>
        <div className="store-product-bottom"><strong>${(item.priceMinor / 100).toFixed(2)}</strong></div></div>
      </Link>)}
    </div>
  </section>;
}
