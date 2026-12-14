import type { Metadata } from "next";
import "./globals.css";
import { webSession } from "@/lib/web-session";
import 'svgmap/dist/svgMap.min.css';
import SessionProvider from "@/utils/SessionProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Providers from "@/Providers";
import SessionTimeoutWrapper from "@/components/SessionTimeoutWrapper";



export const metadata: Metadata = {
  title: "Smartiva",
  description: "Shop electronics on Smartiva.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { session, tenant } = await webSession();
  return (
    <html lang="en" data-theme="light">
      <body className="font-sans">
        <SessionProvider session={session}>
          <SessionTimeoutWrapper />
          <Header storeName={tenant?.name || "Smartiva"} themeColor={tenant?.themeColor || "#0B5ED7"} />
          <Providers>
            {tenant?.isActive ? children : <main className="p-12 text-center"><h1 className="text-3xl font-bold">This store is unavailable</h1></main>}
          </Providers>
          <Footer storeName={tenant?.name || "Smartiva"} />
        </SessionProvider>
      </body>
    </html>
  );
}
