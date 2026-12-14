"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";

export default function HeaderTop() {
  const { data: session } = useSession();
  const role = session?.user?.role;

  return <div className="bg-blue-600 px-5 py-2 text-sm text-white">
    <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-2">
      <nav aria-label="Store" className="flex flex-wrap gap-4">
        <Link href="/">Home</Link><Link href="/shop">Shop electronics</Link>
      </nav>
      <nav aria-label="Account" className="flex flex-wrap gap-4">
        {session?.user ? <>
          <Link href="/account">My account</Link>
          {role && ["admin", "platform_owner"].includes(role) && <Link href="/admin">Store admin</Link>}
          {role === "platform_owner" && <Link href="/admin/tenants">Manage stores</Link>}
          <button type="button" onClick={() => signOut({ callbackUrl: "/" })}>Log out</button>
        </> : <>
          <Link href="/login">Login</Link><Link href="/register">Register</Link>
        </>}
      </nav>
    </div>
  </div>;
}
