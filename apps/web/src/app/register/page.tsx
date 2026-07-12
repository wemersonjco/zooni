"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register(email, username, password);
      router.push("/play");
    } catch (err: any) {
      setError(err.message || "Falha ao cadastrar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto mt-16 card-frame p-6">
      <h1 className="text-2xl font-display text-zooni-gold mb-4">Criar conta</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <input className="input-field" type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="input-field" type="text" placeholder="Nome de usuário" value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} />
        <input className="input-field" type="password" placeholder="Senha (mín. 6 caracteres)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Criando…" : "Criar conta"}</button>
      </form>
      <p className="text-sm text-zinc-400 mt-4">
        Já tem conta? <Link href="/login" className="text-zooni-gold">Entrar</Link>
      </p>
    </div>
  );
}
