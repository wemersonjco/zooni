"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function PlayPage() {
  const router = useRouter();
  const [decks, setDecks] = useState<any[]>([]);
  const [deckId, setDeckId] = useState<string>("");
  const [mode, setMode] = useState<"local" | "ai" | "ranked" | "private">("ai");
  const [difficulty, setDifficulty] = useState<"Facil" | "Medio" | "Dificil">("Medio");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.decks.list().then((rows) => {
      setDecks(rows);
      const valid = rows.find((d) => d.isValid);
      if (valid) setDeckId(valid.id);
    });
  }, []);

  async function startMatch() {
    if (!deckId) {
      setError("Selecione um deck válido (40 cartas) antes de jogar.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const state = await api.matches.create({ mode, deckId, aiDifficulty: mode === "ai" ? difficulty : undefined });
      router.push(`/match/${state.matchId}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-display text-zooni-gold mb-4">Jogar</h1>

      <div className="card-frame p-4 mb-4">
        <p className="text-sm text-zinc-400 mb-2">Modo</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: "local", label: "Local (hot-seat)" },
            { id: "ai", label: "Contra a IA" },
            { id: "ranked", label: "Ranqueada" },
            { id: "private", label: "Partida privada" },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id as any)}
              className={`text-sm py-2 rounded border ${mode === m.id ? "bg-zooni-gold text-zooni-bg border-zooni-gold" : "border-zooni-gold/40"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {mode === "ai" && (
        <div className="card-frame p-4 mb-4">
          <p className="text-sm text-zinc-400 mb-2">Dificuldade da IA</p>
          <div className="flex gap-2">
            {(["Facil", "Medio", "Dificil"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`flex-1 text-sm py-2 rounded border ${difficulty === d ? "bg-zooni-gold text-zooni-bg border-zooni-gold" : "border-zooni-gold/40"}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}

      {(mode === "ranked" || mode === "private") && (
        <p className="text-xs text-amber-400 mb-4">
          Lobby/matchmaking completo faz parte da Fase 2 de infraestrutura (ver docs/ARCHITECTURE.md). A partida será criada em estado
          &quot;aguardando adversário&quot;.
        </p>
      )}

      <div className="card-frame p-4 mb-4">
        <p className="text-sm text-zinc-400 mb-2">Deck</p>
        <select className="input-field" value={deckId} onChange={(e) => setDeckId(e.target.value)}>
          <option value="">Selecione…</option>
          {decks.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} {d.isValid ? "" : "(inválido)"}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
      <button className="btn-primary w-full" onClick={startMatch} disabled={busy}>
        {busy ? "Criando partida…" : "Começar partida"}
      </button>
    </div>
  );
}
