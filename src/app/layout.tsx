import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap"
});

export const metadata: Metadata = {
  title: "FindMe! | Marketplace Local",
  description: "Marketplace hiperlocal para compradores y negocios locales."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${inter.className} account-buyer`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
