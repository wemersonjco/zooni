"use client";

import { useAuth } from "@/lib/auth";

export default function SettingsPage() {
  const { user } = useAuth();
  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-display text-zooni-gold mb-4">Configurações</h1>
      <div className="card-frame p-4 space-y-2 text-sm">
        <p>
          <span className="text-zinc-400">Usuário:</span> {user?.username}
        </p>
        <p>
          <span className="text-zinc-400">E-mail:</span> {user?.email}
        </p>
      </div>
      <p className="text-xs text-zinc-500 mt-4">
        Preferências de áudio/animações e reconexão automática são gerenciadas pelo motor no backend; esta tela é o ponto de
        extensão para preferências de conta.
      </p>
    </div>
  );
}
