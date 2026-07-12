"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

export function Navbar() {
  const { user, logout } = useAuth();
  return (
    <nav className="flex items-center justify-between px-6 py-3 border-b border-zooni-gold/30 bg-zooni-panel">
      <Link href="/" className="text-xl font-display font-bold text-zooni-gold tracking-wide">
        ZOONI
      </Link>
      {user ? (
        <div className="flex items-center gap-4 text-sm">
          <Link href="/collection" className="hover:text-zooni-gold">Coleção</Link>
          <Link href="/decks" className="hover:text-zooni-gold">Decks</Link>
          <Link href="/play" className="hover:text-zooni-gold">Jogar</Link>
          <Link href="/history" className="hover:text-zooni-gold">Histórico</Link>
          <Link href="/settings" className="hover:text-zooni-gold">Config.</Link>
          <span className="text-zooni-gold">{user.username}</span>
          <button onClick={logout} className="btn-secondary text-xs">Sair</button>
        </div>
      ) : (
        <div className="flex gap-3 text-sm">
          <Link href="/login" className="hover:text-zooni-gold">Entrar</Link>
          <Link href="/register" className="hover:text-zooni-gold">Cadastrar</Link>
        </div>
      )}
    </nav>
  );
}
