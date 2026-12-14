"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { StoreBrand } from "@/shared/branding.cjs";

const schemes = {
  studio: { label: "Studio Blue", primary: "#0B5ED7", accent: "#176DDE", page: "#F4F7FE" },
  orbit: { label: "Orbit Violet", primary: "#5B3BB8", accent: "#7549D7", page: "#F7F4FF" },
  grove: { label: "Grove Green", primary: "#137452", accent: "#1C795D", page: "#F2F8F4" },
};

export default function BrandEditor({ initial, endpoint, onSave, customHost }: {
  initial: StoreBrand; endpoint: string; onSave?: () => void; customHost?: string | null;
}) {
  const [brand, setBrand] = useState(initial);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [domain, setDomain] = useState(customHost || "");
  const router = useRouter();
  const field = (key: "name" | "tagline" | "heroTitle" | "heroDescription" | "searchPlaceholder" | "supportEmail" | "heroImage" | "logo", label: string, limit: number) =>
    <label className="brand-field">{label}
      <input value={brand[key] || ""} maxLength={limit} required={key === "name"}
        onChange={(event) => setBrand({ ...brand, [key]: event.target.value })} />
    </label>;
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const { name, logo, theme, ...profile } = brand;
      const response = await fetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, logo, themeColor: theme.primary, brand: { ...profile, accent: theme.accent }, ...(customHost !== undefined ? { customHost: domain.trim() } : {}) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save branding.");
      setBrand(data.brand);
      setNotice("Branding saved.");
      onSave?.();
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save branding.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={save} className="brand-editor">
    <div className="brand-fields">
      <fieldset className="theme-options"><legend>Theme preset</legend>
        {Object.entries(schemes).map(([key, scheme]) => <button type="button" key={key} aria-pressed={key === brand.preset}
          onClick={() => setBrand({ ...brand, preset: key, theme: { ...brand.theme, primary: scheme.primary, accent: scheme.accent, page: scheme.page } })}>
          <span style={{ background: scheme.primary }} />{scheme.label}
        </button>)}
      </fieldset>
      <div className="color-fields">
        <label className="brand-field">Primary color<input type="color" value={brand.theme.primary}
          onChange={(event) => setBrand({ ...brand, theme: { ...brand.theme, primary: event.target.value } })} /></label>
        <label className="brand-field">Accent color<input type="color" value={brand.theme.accent}
          onChange={(event) => setBrand({ ...brand, theme: { ...brand.theme, accent: event.target.value } })} /></label>
      </div>
      {field("name", "Store name", 100)}
      {customHost !== undefined && <label className="brand-field">Custom hostname
        <input value={domain} placeholder="shop.example.com" onChange={(event) => setDomain(event.target.value)} maxLength={253} />
      </label>}
      {field("logo", "Logo URL or storefront path", 512)}
      {field("tagline", "Store tagline", 90)}
      {field("heroTitle", "Home heading", 100)}
      {field("heroDescription", "Home description", 240)}
      {field("heroImage", "Home image URL or storefront path", 512)}
      {field("searchPlaceholder", "Search placeholder", 70)}
      {field("supportEmail", "Support email", 120)}
      {notice && <p role="status">{notice}</p>}
      <button className="store-button" disabled={busy}>{busy ? "Saving…" : "Save branding"}</button>
    </div>
    <aside className="brand-preview" style={{ background: brand.theme.page }}>
      <strong style={{ color: brand.theme.primary }}>{brand.name}</strong>
      <div style={{ background: `linear-gradient(130deg,${brand.theme.primary},${brand.theme.accent})`, color: brand.theme.onPrimary }}>
        {brand.tagline && <p>{brand.tagline}</p>}
        <h2>{brand.heroTitle}</h2>
        <p>{brand.heroDescription}</p>
      </div>
      <p className="muted">{brand.searchPlaceholder}</p>
    </aside>
  </form>;
}
