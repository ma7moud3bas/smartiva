"use client";

import { FormEvent, useEffect, useState } from "react";
import BrandEditor from "@/components/BrandEditor";
import type { StoreBrand } from "@/shared/branding.cjs";
import DashboardSidebar from "@/components/DashboardSidebar";

type Store = { slug: string; name: string; themeColor: string; isActive: boolean; customHost: string | null; brand: StoreBrand };
const endpoint = "/api/platform/tenants";

export default function StoreManager() {
  const [stores, setStores] = useState<Store[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Store>();
  async function load() {
    const response = await fetch(endpoint);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    setStores(result.items);
  }
  useEffect(() => { load().catch((error: Error) => setNote(error.message)); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true);
    try {
      const response = await fetch(editing ? endpoint + "/" + editing.slug : endpoint, {
        method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setNote(editing ? "Store updated." : "Store created.");
      setEditing(undefined);
      form.reset();
      await load();
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Could not save the store.");
    } finally { setBusy(false); }
  }

  async function toggle(store: Store) {
    const response = await fetch(endpoint + "/" + store.slug, { method: "PATCH",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !store.isActive }) });
    const data = await response.json();
    setNote(response.ok ? (store.isActive ? "Store suspended." : "Store reactivated.") : data.error);
    if (response.ok) await load();
  }
  return <div className="flex flex-col bg-white text-black xl:flex-row">
    <DashboardSidebar />
    <main className="w-full max-w-4xl space-y-6 p-6">
      <h1 className="text-3xl font-bold">Manage stores</h1>
      {note && <p role="status">{note}</p>}
      <div className="space-y-3">
        {stores.map((store) => <article key={store.slug} className="flex flex-wrap items-center gap-3 rounded border p-4">
          <div className="mr-auto"><h2 className="font-bold" style={{ color: store.themeColor }}>{store.name}</h2>
            <p>{store.customHost || store.slug} · {store.isActive ? "Active" : "Suspended"}</p></div>
          <button className="btn btn-sm" type="button" onClick={() => setEditing(store)}>Edit branding</button>
          <button className="btn btn-sm" type="button" onClick={() => toggle(store).catch((error: Error) => setNote(error.message))}>
            {store.isActive ? "Suspend" : "Reactivate"}
          </button>
        </article>)}
      </div>
      {editing && <section><h2 className="section-title">Edit {editing.name}</h2><BrandEditor key={editing.slug} initial={editing.brand} customHost={editing.customHost} endpoint={endpoint + "/" + editing.slug} onSave={() => { setNote("Branding saved."); setEditing(undefined); void load(); }} /><button className="btn" onClick={() => setEditing(undefined)}>Cancel edit</button></section>}
      {!editing && <form className="grid max-w-xl gap-3 rounded border p-5" onSubmit={submit}>
        <h2 className="text-xl font-bold">Create a store</h2>
        {!editing && <label>Store slug <input className="input input-bordered block w-full" name="slug" required /></label>}
        <label>Name <input className="input input-bordered block w-full" name="name"  required /></label>
        <label>Custom hostname (optional) <input className="input input-bordered block w-full" name="customHost" placeholder="shop.example.com" /></label>
        <label>Theme color <input className="input input-bordered block w-full" name="themeColor" type="color" defaultValue="#0b5ed7" /></label>
        {!editing && <>
          <label>Administrator email <input className="input input-bordered block w-full" name="email" type="email" required /></label>
          <label>Administrator password <input className="input input-bordered block w-full" name="password" type="password" minLength={12} required /></label>
        </>}
        <button className="btn btn-primary" type="submit" disabled={busy}>Create store</button>
      </form>}
    </main>
  </div>;
}
