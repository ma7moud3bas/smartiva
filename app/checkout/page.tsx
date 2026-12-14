"use client";

import { FormEvent, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useProductStore } from "@/app/_zustand/store";

type Quote = { subtotalMinor: number; shippingMinor: number; taxMinor: number; discountMinor: number; totalMinor: number };
const fields = [
  ["name", "First name"], ["lastname", "Last name"], ["email", "Email address"],
  ["phone", "Phone"], ["address", "Street address"], ["apartment", "Apartment (optional)"],
  ["city", "City"], ["country", "Country"], ["postalCode", "Postal code"],
];
const dollars = (minor: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(minor / 100);

export default function CheckoutPage() {
  const { data: session } = useSession();
  const products = useProductStore((state) => state.products);
  const [quote, setQuote] = useState<Quote>();
  const [coupon, setCoupon] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [initializing, setInitializing] = useState(true);

  async function loadQuote(code: string) {
    const response = await fetch("/api/storefront/v1/checkout/quote", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coupon: code, items: products.map(({ id, amount }) => ({ productId: id, quantity: amount })) }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Could not check the order total.");
    setQuote(payload);
  }

  useEffect(() => {
    setInitializing(false);
    if (products.length) loadQuote(coupon).catch((e: Error) => setError(e.message));
    // Only recalculate automatically when the cart changes. The coupon has its own Apply action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products]);

  async function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote || busy) return;
    setError("");
    const prior = sessionStorage.getItem("smartiva-checkout");
    if (prior) {
      const payment = JSON.parse(prior);
      if (!["PAID", "EXPIRED"].includes(payment.status) && payment.id) {
        window.location.assign(`/checkout/result?checkout=${payment.id}`);
        return;
      }
    }
    setBusy(true);
    const draft = prior ? JSON.parse(prior) : {};
    const key = draft.id ? crypto.randomUUID().replaceAll("-", "") : draft.key || crypto.randomUUID().replaceAll("-", "");
    const requestId = draft.id ? crypto.randomUUID() : draft.requestId || crypto.randomUUID();
    const items = products.map(({ id, amount }) => ({ productId: id, quantity: amount }));
    sessionStorage.setItem("smartiva-checkout", JSON.stringify({ key, requestId, items }));
    try {
      const shipping = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch("/api/storefront/v1/checkout/sessions", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Checkout-Key": key },
        body: JSON.stringify({ idempotencyKey: requestId, items, shipping, coupon, totalMinor: quote.totalMinor }),
      });
      const payment = await response.json();
      if (!response.ok) throw new Error(payment.error || "Could not open Stripe Checkout.");
      sessionStorage.setItem("smartiva-checkout", JSON.stringify({ ...payment, key, items }));
      window.location.assign(payment.checkoutUrl || `/checkout/result?checkout=${payment.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open Stripe Checkout.");
      setBusy(false);
    }
  }

  if (initializing) return <main className="p-8">Loading checkout…</main>;
  if (!products.length) return <main className="p-8 text-center"><h1 className="text-3xl font-bold">Your cart is empty</h1>
    <Link className="btn btn-primary mt-5" href="/shop">Browse products</Link></main>;
  return <main className="mx-auto max-w-5xl p-6 text-black">
    <h1 className="mb-6 text-3xl font-extrabold">Checkout</h1>
    {!session?.user && <Link className="mb-5 block text-blue-700 underline" href="/login?callbackUrl=%2Fcheckout">Sign in to save this order to your account</Link>}
    <form onSubmit={pay} className="grid gap-7 md:grid-cols-[1.1fr_1fr]">
      <section className="grid content-start grid-cols-2 gap-3">
        <h2 className="col-span-2 text-xl font-bold">Contact and shipping</h2>
        {fields.map(([name, label]) => <label key={name} className={name === "address" || name === "email" ? "col-span-2" : ""}>
          <span className="mb-1 block text-sm font-semibold">{label}</span>
          <input className="input input-bordered w-full" required={name !== "apartment"} name={name}
            type={name === "email" ? "email" : name === "phone" ? "tel" : "text"}
            defaultValue={name === "email" ? session?.user?.email || "" : undefined} />
        </label>)}
      </section>
      <section className="space-y-4 self-start rounded-lg border bg-slate-50 p-5">
        <h2 className="text-xl font-bold">Order summary</h2>
        {products.map((product) => <p className="flex justify-between gap-4" key={product.id}>
          <span>{product.title} × {product.amount}</span><span>{dollars(product.price * product.amount * 100)}</span>
        </p>)}
        {quote && <dl className="space-y-2 border-y py-3">
          {([["Subtotal", quote.subtotalMinor], ["Shipping", quote.shippingMinor], ["Tax", quote.taxMinor],
            ...(quote.discountMinor ? [["Discount", -quote.discountMinor] as const] : []), ["Total", quote.totalMinor]] as const)
            .map(([label, value]) => <div className="flex justify-between" key={label}><dt>{label}</dt><dd>{dollars(value)}</dd></div>)}
        </dl>}
        <div className="flex gap-2"><input className="input input-bordered min-w-0 flex-1" aria-label="Coupon code"
          placeholder="Coupon code" defaultValue={coupon} id="checkout-coupon" />
          <button className="btn" type="button" onClick={async () => {
            const code = (document.getElementById("checkout-coupon") as HTMLInputElement).value.trim();
            setError("");
            try { await loadQuote(code); setCoupon(code); } catch (e) { if (e instanceof Error) setError(e.message); }
          }}>Apply</button></div>
        {error && <p className="text-red-700" role="alert">{error}</p>}
        <button type="submit" disabled={busy || !quote} className="btn btn-primary w-full">{busy ? "Opening Stripe…" : "Pay by card with Stripe"}</button>
      </section>
    </form>
  </main>;
}
