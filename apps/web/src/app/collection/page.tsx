"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { CardTile } from "@/components/CardTile";

export default function CollectionPage() {
  const [cards, setCards] = useState<any[]>([]);
  const [owned, setOwned] = useState<Record<string, number>>({});
  const [filterType, setFilterType] = useState<string>("Animal");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.cards().then(setCards).catch((e) => setError(e.message));
    api
      .collection()
      .then((rows) => setOwned(Object.fromEntries(rows.map((r) => [r.cardId, r.quantity]))))
      .catch(() => setOwned({}));
  }, []);

  const types = ["Animal", "Construcao", "Acao", "Recurso", "EventoGlobal", "AmeacaGlobal", "EstacaoDoAno"];
  const filtered = cards.filter((c) => c.type === filterType && c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <h1 className="text-2xl font-display text-zooni-gold mb-4">Coleção</h1>
      {error && <p className="text-red-400 text-sm mb-2">{error}</p>}
      <div className="flex flex-wrap gap-2 mb-4">
        {types.map((t) => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`text-xs px-3 py-1 rounded-full border ${
              filterType === t ? "bg-zooni-gold text-zooni-bg border-zooni-gold" : "border-zooni-gold/40 text-zooni-gold"
            }`}
          >
            {t}
          </button>
        ))}
        <input
          className="input-field max-w-xs ml-auto"
          placeholder="Pesquisar…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {filtered.length === 0 && (
        <p className="text-zinc-400 text-sm">
          Nenhuma carta nesta categoria ainda (ver docs/RULES_NOTES.md — Construções e Ações não possuem arte fornecida nesta versão).
        </p>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {filtered.map((c) => (
          <CardTile key={c.id} name={c.name} image={c.image} subtitle={c.data?.scientificName} qty={owned[c.id]} />
        ))}
      </div>
    </div>
  );
}
