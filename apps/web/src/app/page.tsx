"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) return <p className="text-center mt-20 text-zooni-gold">Carregando…</p>;

  return (
    <div className="text-center mt-16 space-y-6">
      <h1 className="text-5xl font-display font-bold text-zooni-gold">ZOONI</h1>
      <p className="text-lg text-zinc-300 max-w-xl mx-auto">
        Um jogo de cartas sobre biodiversidade: monte seu Deck de Animais, construa sua Reserva e proteja sua Vida
        das ameaças ambientais até reduzir a Reserva adversária a zero.
      </p>
      {user ? (
        <Link href="/play" className="btn-primary inline-block">Jogar agora</Link>
      ) : (
        <div className="flex justify-center gap-4">
          <Link href="/login" className="btn-primary">Entrar</Link>
          <Link href="/register" className="btn-secondary">Criar conta</Link>
        </div>
      )}
    </div>
  );
}
