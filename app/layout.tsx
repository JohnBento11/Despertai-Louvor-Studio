import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import RegistrarSW from "@/components/RegistrarSW";

export const metadata: Metadata = {
  title: "Despertai Louvor Estúdio",
  description: "Organização e produção musical para ministérios de louvor",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Despertai", statusBarStyle: "default" }
};
export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F97316"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <AuthProvider>{children}</AuthProvider>
        <RegistrarSW />
      </body>
    </html>
  );
}
