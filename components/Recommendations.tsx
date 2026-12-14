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
  return <section className="mx-auto max-w-screen-2xl px-6 py-9 text-black">
    <h2 className="mb-5 text-2xl font-bold">{state.heading}</h2>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {state.items.map((item) => <Link href={`/product/${item.slug}`} key={item.id} className="flex flex-col gap-2 rounded-lg border p-3 hover:border-blue-500">
        <img className="h-28 w-full object-contain" src={item.imageUrl} alt="" />
        <span className="font-semibold">{item.title}</span>
        <span className="mt-auto text-blue-700">${(item.priceMinor / 100).toFixed(2)}</span>
      </Link>)}
    </div>
  </section>;
}
