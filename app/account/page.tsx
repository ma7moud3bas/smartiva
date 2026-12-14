"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

type Profile = { name: string; phone: string; email: string };
type Purchase = { id: string; dateTime: string; status: string; totalMinor: number; items?: { id: string; title: string; quantity: number }[] };
const base = "/api/storefront/v1/me";

export default function AccountPage() {
  const { data: session, status } = useSession();
  const [profile, setProfile] = useState<Profile>();
  const [orders, setOrders] = useState<Purchase[]>([]);
  const [detail, setDetail] = useState<Purchase>();
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!session?.user) return;
    Promise.all([fetch(base), fetch(base + "/orders")])
      .then(async ([profileResponse, orderResponse]) => {
        if (!profileResponse.ok || !orderResponse.ok) throw new Error();
        setProfile(await profileResponse.json()); setOrders((await orderResponse.json()).items);
      }).catch(() => setMessage("Could not load your account."));
  }, [session?.user]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch(base, { method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) });
    const data = await response.json();
    if (response.ok) setProfile(data);
    setMessage(response.ok ? "Profile saved." : data.error);
  }

  if (status === "loading") return <main className="p-8">Loading account…</main>;
  if (!session?.user) return <main className="p-8"><Link className="btn btn-primary" href="/login?callbackUrl=%2Faccount">Sign in to your account</Link></main>;
  return <main className="mx-auto max-w-4xl space-y-6 p-6 text-black">
    <h1 className="text-3xl font-bold">My account</h1>
    <div className="flex gap-4"><Link href="/wishlist">Wishlist</Link><Link href="/notifications">Notifications</Link></div>
    {message && <p role="status">{message}</p>}
    {profile && <form onSubmit={save} className="grid max-w-xl grid-cols-2 gap-3 rounded-lg border p-4">
      <p className="col-span-2 font-semibold">{profile.email}</p>
      <label>Name <input className="input input-bordered w-full" name="name" defaultValue={profile.name} required /></label>
      <label>Phone <input className="input input-bordered w-full" name="phone" defaultValue={profile.phone} /></label>
      <button className="btn btn-primary col-span-2" type="submit">Save profile</button>
    </form>}
    <section className="space-y-4">
      <h2 className="text-2xl font-bold">Order history</h2>
      {!orders.length && <p>No orders yet.</p>}
      {orders.map((order) => <button className="flex w-full items-center justify-between rounded border p-3 text-left" type="button"
        key={order.id} onClick={async () => {
          const response = await fetch(base + "/orders/" + encodeURIComponent(order.id));
          if (response.ok) setDetail(await response.json());
          else setMessage("Could not load this order.");
        }}>
        <span>Order {order.id.slice(-8).toUpperCase()}</span><span className="capitalize">{order.status}</span>
        <span>${(order.totalMinor / 100).toFixed(2)}</span>
      </button>)}
      {detail && <div className="rounded border bg-slate-50 p-4">
        <h3 className="font-bold">Order {detail.id.slice(-8).toUpperCase()}</h3>
        {detail.items?.map((item) => <p key={item.id}>{item.quantity} × {item.title}</p>)}
      </div>}
    </section>
  </main>;
}
