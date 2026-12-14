import { redirect } from "next/navigation";
import { webSession } from "@/lib/web-session";
import prisma from "@/utils/db";

export async function requireAdmin() {
  const { session, tenant } = await webSession();
  if (!session?.user || !tenant?.isActive) redirect("/login?callbackUrl=%2Fadmin");
  const user = await prisma.user.findFirst({
    where: { tenantId: tenant.id, id: session.user.id },
    select: { role: true },
  });
  if (!user?.role || !["admin", "platform_owner"].includes(user.role)) redirect("/");
  return { ...session, user: { ...session.user, role: user.role } };
}
