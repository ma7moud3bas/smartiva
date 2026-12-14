import DashboardSidebar from "@/components/DashboardSidebar";
import BrandEditor from "@/components/BrandEditor";
import { webSession } from "@/lib/web-session";
import { resolveBrand } from "@/shared/branding.cjs";

export default async function BrandingPage() {
  const { tenant } = await webSession();
  if (!tenant) return null;
  return <div className="dashboard-shell">
    <DashboardSidebar />
    <main className="dashboard-content">
      <h1 className="section-title">Store branding</h1>
      <p className="muted">Personalize the website and mobile app for {tenant.name}.</p>
      <BrandEditor initial={resolveBrand(tenant)} endpoint="/api/branding" />
    </main>
  </div>;
}
