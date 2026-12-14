import { Suspense } from "react";
import CheckoutResult from "./result";

export default function Page() {
  return <Suspense fallback={<main className="p-8">Checking payment…</main>}><CheckoutResult /></Suspense>;
}
