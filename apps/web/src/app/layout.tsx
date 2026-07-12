import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "ZOONI — Trading Card Game",
  description: "Jogo de cartas online sobre biodiversidade e conservação.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-zooni-bg text-zinc-100">
        <AuthProvider>
          <Navbar />
          <main className="max-w-6xl mx-auto p-6">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
