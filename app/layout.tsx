import type { Metadata } from "next";
import type { CSSProperties } from "react";
import "./globals.css";
import { webSession } from "@/lib/web-session";
import { resolveBrand } from "@/shared/branding.cjs";
import "svgmap/dist/svgMap.min.css";
import SessionProvider from "@/utils/SessionProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Providers from "@/Providers";
import SessionTimeoutWrapper from "@/components/SessionTimeoutWrapper";

export async function generateMetadata(): Promise<Metadata> {
  const { tenant } = await webSession();
  const brand = resolveBrand(tenant);
  return {
    title: tenant?.isActive ? brand.name : "Store unavailable",
    description: brand.tagline || brand.heroDescription,
    ...(brand.logo ? { icons: { icon: brand.logo } } : {}),
  };
}

export default async function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  const { session, tenant } = await webSession();
  const brand = resolveBrand(tenant);
  const colors = {
    ...Object.fromEntries(Object.entries(brand.theme).filter(([key]) => key !== "radius")
      .map(([key, value]) => [`--store-${key}`, value])),
    "--store-radius": `${brand.theme.radius}px`,
  } as CSSProperties;
  return <html lang="en" data-theme="light" data-store-theme={brand.preset} style={colors}>
    <body className="font-sans">
      <SessionProvider session={session}>
        <SessionTimeoutWrapper />
        {tenant?.isActive ? <>
          <a className="skip-link" href="#store-content">Skip to content</a>
          <Header brand={brand} />
          <div id="store-content"><Providers>{children}</Providers></div>
          <Footer brand={brand} />
        </> : <main className="store-width py-20"><h1 className="section-title">This store is unavailable</h1></main>}
      </SessionProvider>
    </body>
  </html>;
}
