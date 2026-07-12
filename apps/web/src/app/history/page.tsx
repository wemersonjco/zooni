"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

export default function HistoryPage() {
  const [matches, setMatches] = useState<any[]>([]);

  useEffect(() => {
    api.matches.list().then(setMatches).catch(() => setMatches([]));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-display text-zooni-gold mb-4">Histórico de Partidas</h1>
      <div className="space-y-2">
        {matches.map((m) => (
          <Link key={m.id} href={`/match/${m.id}`} className="card-frame p-3 flex justify-between items-center hover:border-zooni-gold block">
            <span className="text-sm">
              {m.mode.toUpperCase()} — {new Date(m.createdAt).toLocaleString("pt-BR")}
            </span>
            <span className="text-sm">
              {m.status === "finished" ? (m.winnerId ? "Concluída" : "Empate") : m.status === "in_progress" ? "Em andamento" : "Aguardando"}
            </span>
          </Link>
        ))}
        {matches.length === 0 && <p className="text-zinc-400 text-sm">Nenhuma partida ainda.</p>}
      </div>
    </div>
  );
}
