import Link from "next/link";
import DashboardSidebar from "@/components/DashboardSidebar";
import { requireAdmin } from "@/utils/adminAuth";
import prisma from "@/utils/db";
import { tenantDb } from "@/shared/tenant-db.cjs";

export default async function DashboardPage() {
  const session = await requireAdmin();
  const db = tenantDb(prisma, session.user.tenantId);
  const [products, orders, customers] = await Promise.all([
    db.product.count(), db.customer_order.count(), db.user.count({ where: { role: "user" } }),
  ]);
  return <div className="flex flex-col bg-white text-black xl:flex-row">
    <DashboardSidebar />
    <main className="w-full p-6">
      <h1 className="mb-5 text-3xl font-bold">Store dashboard</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {([["Products", products, "/admin/products"], ["Orders", orders, "/admin/orders"], ["Customers", customers, "/admin/users"]] as const)
          .map(([label, count, href]) => <Link href={href} key={label} className="rounded-lg border p-5">
            <h2 className="font-semibold">{label}</h2><p className="text-3xl font-bold">{count}</p>
          </Link>)}
      </div>
      {session.user.role === "platform_owner" && <Link className="btn btn-primary mt-5" href="/admin/tenants">Manage stores</Link>}
    </main>
  </div>;
}
