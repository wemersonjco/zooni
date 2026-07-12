"use client";

import { cardImageSrc } from "./CardTile";

export function MiniCard({
  cardId,
  catalogById,
  onClick,
  selected,
  dimmed,
}: {
  cardId: string | null;
  catalogById: Record<string, any>;
  onClick?: () => void;
  selected?: boolean;
  dimmed?: boolean;
}) {
  if (!cardId) {
    return <div className="border border-dashed border-zooni-gold/20 rounded aspect-[3/4] bg-black/10" />;
  }
  const card = catalogById[cardId];
  return (
    <button
      onClick={onClick}
      className={`relative aspect-[3/4] rounded overflow-hidden border ${
        selected ? "border-zooni-gold ring-2 ring-zooni-gold" : "border-zooni-gold/30"
      } ${dimmed ? "opacity-50" : ""}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={cardImageSrc(card?.image)} alt={card?.name ?? cardId} className="w-full h-full object-cover" />
      {card?.impacto !== undefined && card?.impacto !== null && (
        <span className="absolute top-0 right-0 bg-black/70 text-white text-[10px] px-1 rounded-bl">{card.impacto}</span>
      )}
    </button>
  );
}
