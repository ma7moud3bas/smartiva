"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useProductStore } from "@/app/_zustand/store";

type Payment = { key: string; id: string; status: string; orderId?: string; checkoutUrl?: string; items: {productId: string; quantity: number}[] };

export default function CheckoutResult() {
  const params = useSearchParams();
  const id = params.get("checkout");
  const fromApp = params.get("from") === "app";
  const canceled = params.get("canceled") === "1";
  const [payment, setPayment] = useState<Payment>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = useCallback(async (cancel = false) => {
    const saved = sessionStorage.getItem("smartiva-checkout");
    const local: Payment | null = saved ? JSON.parse(saved) : null;
    if (!local || local.id !== id) {
      setError("This payment can be checked from the tab that started checkout.");
      return;
    }
    if (["PAID", "EXPIRED"].includes(local.status)) { setPayment(local); return; }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/storefront/v1/checkout/sessions/${encodeURIComponent(local.id)}${cancel ? "/cancel" : ""}`, {
        method: cancel ? "POST" : "GET", headers: { "X-Checkout-Key": local.key },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not confirm payment.");
      const next = { ...local, ...result };
      sessionStorage.setItem("smartiva-checkout", JSON.stringify(next));
      if (result.status === "PAID") {
        const store = useProductStore.getState();
        for (const { productId, quantity } of local.items) {
          const found = useProductStore.getState().products.find((item) => item.id === productId);
          if (!found) continue;
          if (found.amount <= quantity) store.removeFromCart(productId);
          else store.updateCartAmount(productId, found.amount - quantity);
        }
        store.calculateTotals();
      }
      setPayment(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not confirm payment.");
    } finally { setBusy(false); }
  }, [id]);

  useEffect(() => { if (!fromApp) void update(); }, [fromApp, update]);

  if (fromApp) return <main className="mx-auto max-w-xl space-y-5 p-9 text-center">
    <h1 className="text-3xl font-bold">Return to Smartiva</h1>
    <p>Open the app to check the payment status and see your order.</p>
    <a href="smartiva://checkout" className="btn btn-primary">Return to the app</a>
  </main>;

  const paid = payment?.status === "PAID";
  const expired = payment?.status === "EXPIRED";
  return <main className="mx-auto max-w-xl space-y-5 p-9 text-center text-black">
    <h1 className="text-3xl font-bold">{paid ? "Payment confirmed" : expired ? "Checkout canceled" : canceled ? "Payment was not completed" : "Payment status"}</h1>
    {paid && <p>Order reference <strong>{payment?.orderId?.slice(-8).toUpperCase()}</strong></p>}
    {paid && <Link className="btn btn-primary" href="/account">View your orders</Link>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!paid && !expired && <div className="flex flex-wrap justify-center gap-2">
      <button className="btn" type="button" disabled={busy} onClick={() => update()}>{busy ? "Checking…" : "Check payment status"}</button>
      {payment?.checkoutUrl && <a className="btn btn-primary" href={payment.checkoutUrl}>Resume Stripe Checkout</a>}
      {payment && <button className="btn" type="button" disabled={busy} onClick={() => update(true)}>Cancel checkout</button>}
    </div>}
    <Link className="block text-blue-700 underline" href={paid ? "/shop" : "/cart"}>{paid ? "Continue shopping" : "Back to cart"}</Link>
  </main>;
}
