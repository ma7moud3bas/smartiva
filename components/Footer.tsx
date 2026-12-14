import Link from "next/link";

export default function Footer({ storeName }: { storeName: string }) {
  return <footer className="border-t bg-slate-50 px-6 py-8 text-slate-800">
    <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-5">
      <Link href="/" className="text-xl font-extrabold">{storeName}</Link>
      <nav aria-label="Footer navigation" className="flex flex-wrap gap-5">
        <Link href="/shop">Shop electronics</Link>
        <Link href="/wishlist">Wishlist</Link>
        <Link href="/account">My account</Link>
        <Link href="/cart">Cart</Link>
      </nav>
    </div>
  </footer>;
}
