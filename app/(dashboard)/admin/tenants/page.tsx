import { redirect } from "next/navigation";
import { requireAdmin } from "@/utils/adminAuth";
import StoreManager from "./stores";

export default async function TenantsPage() {
  const session = await requireAdmin();
  if (session.user.role !== "platform_owner") redirect("/admin");
  return <StoreManager />;
}
