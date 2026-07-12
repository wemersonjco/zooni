"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { CardTile } from "@/components/CardTile";

const MAX_COPIES = 4;
const DECK_SIZE = 40;

export default function DeckBuilderPage() {
  const [catalog, setCatalog] = useState<any[]>([]);
  const [myDecks, setMyDecks] = useState<any[]>([]);
  const [deckId, setDeckId] = useState<string | null>(null);
  const [deckName, setDeckName] = useState("Novo Deck");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.cards("Animal"), api.cards("Construcao")]).then(([animais, construcoes]) => setCatalog([...animais, ...construcoes]));
    refreshDecks();
  }, []);

  function refreshDecks() {
    api.decks.list().then(setMyDecks).catch(() => setMyDecks([]));
  }

  const filtered = catalog.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
  const totalCards = Object.values(counts).reduce((a, b) => a + b, 0);

  const curve = useMemo(() => {
    const buckets: Record<number, number> = {};
    for (const [cardId, qty] of Object.entries(counts)) {
      const card = catalog.find((c) => c.id === cardId);
      const cost = card?.data?.cost ?? 0;
      buckets[cost] = (buckets[cost] ?? 0) + qty;
    }
    return buckets;
  }, [counts, catalog]);
  const maxCurve = Math.max(1, ...Object.values(curve));

  function addCard(cardId: string) {
    setCounts((prev) => {
      const current = prev[cardId] ?? 0;
      if (current >= MAX_COPIES || totalCards >= DECK_SIZE) return prev;
      return { ...prev, [cardId]: current + 1 };
    });
  }

  function removeCard(cardId: string) {
    setCounts((prev) => {
      const current = prev[cardId] ?? 0;
      if (current <= 0) return prev;
      const next = { ...prev, [cardId]: current - 1 };
      if (next[cardId] === 0) delete next[cardId];
      return next;
    });
  }

  function loadDeck(deck: any) {
    setDeckId(deck.id);
    setDeckName(deck.name);
    const map: Record<string, number> = {};
    for (const dc of deck.cards ?? []) map[dc.cardId] = dc.quantity;
    setCounts(map);
  }

  function newDeck() {
    setDeckId(null);
    setDeckName("Novo Deck");
    setCounts({});
  }

  async function save() {
    const cardIds: string[] = [];
    for (const [id, qty] of Object.entries(counts)) for (let i = 0; i < qty; i++) cardIds.push(id);
    try {
      if (deckId) {
        const res = await api.decks.update(deckId, { name: deckName, cardIds });
        setMessage(res.validation?.valid ? "Deck salvo e válido (40 cartas)." : `Deck salvo, mas inválido: ${res.validation?.errors?.join(" ")}`);
      } else {
        const res = await api.decks.create({ name: deckName, cardIds });
        setDeckId(res.id);
        setMessage(res.validation?.valid ? "Deck criado e válido (40 cartas)." : `Deck criado, mas inválido: ${res.validation?.errors?.join(" ")}`);
      }
      refreshDecks();
    } catch (e: any) {
      setMessage(e.message);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <h1 className="text-2xl font-display text-zooni-gold mb-2">Editor de Deck</h1>
        <input className="input-field mb-3" placeholder="Pesquisar carta…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[60vh] overflow-y-auto pr-1">
          {filtered.map((c) => (
            <div
              key={c.id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/card-id", c.id)}
            >
              <CardTile name={c.name} image={c.image} subtitle={`Custo ${c.data?.cost ?? 0}`} onClick={() => addCard(c.id)} />
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="card-frame p-4 mb-4">
          <input className="input-field mb-2" value={deckName} onChange={(e) => setDeckName(e.target.value)} />
          <p className="text-sm text-zinc-400 mb-2">
            {totalCards} / {DECK_SIZE} cartas
          </p>
          <div className="flex gap-2 mb-3">
            <button className="btn-primary flex-1" onClick={save}>Salvar</button>
            <button className="btn-secondary" onClick={newDeck}>Novo</button>
          </div>
          {message && <p className="text-xs text-zooni-gold">{message}</p>}
        </div>

        <div
          className="card-frame p-4 mb-4 min-h-[120px]"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const cardId = e.dataTransfer.getData("text/card-id");
            if (cardId) addCard(cardId);
          }}
        >
          <p className="text-xs text-zinc-400 mb-2">Arraste cartas até aqui, ou clique nelas à esquerda</p>
          <div className="space-y-1 max-h-[30vh] overflow-y-auto">
            {Object.entries(counts).map(([cardId, qty]) => {
              const card = catalog.find((c) => c.id === cardId);
              return (
                <div key={cardId} className="flex items-center justify-between text-sm">
                  <span>{card?.name ?? cardId}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => removeCard(cardId)} className="text-zooni-gold">−</button>
                    <span>{qty}</span>
                    <button onClick={() => addCard(cardId)} className="text-zooni-gold">+</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-frame p-4 mb-4">
          <p className="text-xs text-zinc-400 mb-2">Curva de custo</p>
          <div className="flex items-end gap-2 h-24">
            {[0, 1, 2, 3, 4].map((cost) => (
              <div key={cost} className="flex-1 flex flex-col items-center justify-end h-full">
                <div
                  className="bg-zooni-gold w-full rounded-t"
                  style={{ height: `${((curve[cost] ?? 0) / maxCurve) * 100}%` }}
                />
                <span className="text-[10px] mt-1">{cost}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-frame p-4">
          <p className="text-xs text-zinc-400 mb-2">Meus decks</p>
          <div className="space-y-1">
            {myDecks.map((d) => (
              <button key={d.id} onClick={() => loadDeck(d)} className="block w-full text-left text-sm hover:text-zooni-gold">
                {d.name} {d.isValid ? "✅" : "⚠️"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
