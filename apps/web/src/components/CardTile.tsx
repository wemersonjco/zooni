"use client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";
const ASSET_ORIGIN = API_URL.replace(/\/api$/, "");

export function cardImageSrc(image: string | null | undefined): string {
  if (!image) return "/cards/reference/tabuleiro-oficial.jpeg";
  // As imagens são servidas estaticamente pelo Next.js (apps/web/public/cards/...)
  return image;
}

export function CardTile({
  name,
  image,
  subtitle,
  qty,
  onClick,
  selected,
}: {
  name: string;
  image: string | null;
  subtitle?: string;
  qty?: number;
  onClick?: () => void;
  selected?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`card-frame relative overflow-hidden text-left w-full transition-transform hover:scale-[1.02] ${
        selected ? "ring-2 ring-zooni-gold" : ""
      }`}
    >
      <div className="aspect-[3/4] bg-black/30 relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cardImageSrc(image)} alt={name} className="w-full h-full object-cover" />
        {qty !== undefined && (
          <span className="absolute top-1 right-1 bg-zooni-gold text-zooni-bg text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
            {qty}
          </span>
        )}
      </div>
      <div className="p-2">
        <p className="text-xs font-semibold truncate">{name}</p>
        {subtitle && <p className="text-[10px] text-zinc-400 truncate">{subtitle}</p>}
      </div>
    </button>
  );
}
