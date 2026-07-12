"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { joinMatch, onActionError, onState, sendAction } from "@/lib/socket";
import type { MatchState, PlayerAction } from "@zooni/shared-types";
import { MiniCard } from "@/components/BoardColumn";
import { cardImageSrc } from "@/components/CardTile";

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [state, setState] = useState<MatchState | null>(null);
  const [catalogById, setCatalogById] = useState<Record<string, any>>({});
  const [error, setError] = useState<string | null>(null);

  const [selectedHand, setSelectedHand] = useState<string | null>(null);
  const [sacrifices, setSacrifices] = useState<string[]>([]);
  const [selectedBoardAnimal, setSelectedBoardAnimal] = useState<string | null>(null);

  useEffect(() => {
    api.cards().then((rows) => setCatalogById(Object.fromEntries(rows.map((r) => [r.id, { ...r.data, image: r.image, name: r.name }]))));
  }, []);

  useEffect(() => {
    if (!id) return;
    joinMatch(id);
    const offState = onState(setState);
    const offErr = onActionError((e) => setError(e.error));
    return () => {
      offState();
      offErr();
    };
  }, [id]);

  const me = useMemo(() => state?.players.find((p) => p.playerId === user?.id) ?? state?.players[0], [state, user]);
  const opponent = useMemo(() => state?.players.find((p) => p.playerId !== me?.playerId), [state, me]);
  const isMyTurn = state && me && state.players[state.activePlayerIndex].playerId === me.playerId;

  function act(action: PlayerAction) {
    if (!id || !me) return;
    setError(null);
    sendAction(id, me.playerId, action);
  }

  function onHandClick(instanceId: string) {
    setSelectedHand((prev) => (prev === instanceId ? null : instanceId));
    setSacrifices([]);
    setSelectedBoardAnimal(null);
  }

  function onOwnAnimalClick(instanceId: string) {
    if (selectedHand) {
      setSacrifices((prev) => (prev.includes(instanceId) ? prev.filter((x) => x !== instanceId) : [...prev, instanceId]));
    } else {
      setSelectedBoardAnimal((prev) => (prev === instanceId ? null : instanceId));
    }
  }

  function onSlotClick(line: "LinhaDeCampo" | "LinhaDeAcao", column: number) {
    if (!selectedHand) return;
    act({ type: "PLAY_ANIMAL", handInstanceId: selectedHand, line, column, sacrificeInstanceIds: sacrifices });
    setSelectedHand(null);
    setSacrifices([]);
  }

  if (!state || !me || !opponent) {
    return <p className="text-center mt-16 text-zooni-gold">Conectando à partida…</p>;
  }

  return (
    <div className="space-y-4">
      {state.status === "finished" && (
        <div className="card-frame p-4 text-center">
          <p className="text-xl text-zooni-gold">
            {state.winnerPlayerId === me.playerId ? "Vitória!" : "Derrota."} {state.winnerPlayerId === me.playerId ? "🏆" : "💔"}
          </p>
        </div>
      )}

      {error && <p className="text-red-400 text-sm text-center">{error}</p>}

      <PlayerBoard label={opponent.displayName} player={opponent} catalogById={catalogById} mine={false} />

      <GlobalPanel state={state} catalogById={catalogById} />

      <PlayerBoard
        label={`${me.displayName}${isMyTurn ? " (seu turno)" : ""}`}
        player={me}
        catalogById={catalogById}
        mine
        onAnimalClick={onOwnAnimalClick}
        onSlotClick={onSlotClick}
        selectedBoardAnimal={selectedBoardAnimal}
        sacrifices={sacrifices}
      />

      <div className="card-frame p-3">
        <p className="text-xs text-zinc-400 mb-2">
          Mão ({me.hand.length}) — PA restante: {me.paRemaining} — Fase: {state.phase}
          {selectedHand && ` — selecione ${sacrifices.length} sacrifício(s) e depois um espaço vazio`}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {me.hand.map((c) => (
            <div key={c.instanceId} className="w-20 flex-shrink-0">
              <MiniCard cardId={c.cardId} catalogById={catalogById} onClick={() => onHandClick(c.instanceId)} selected={selectedHand === c.instanceId} />
            </div>
          ))}
        </div>
      </div>

      {isMyTurn && (
        <div className="flex flex-wrap gap-2 justify-center">
          {selectedBoardAnimal && (
            <>
              <button className="btn-secondary" onClick={() => act({ type: "MOVE_ANIMAL", instanceId: selectedBoardAnimal })}>
                Mover
              </button>
              <button className="btn-secondary" onClick={() => act({ type: "ATTACK", instanceId: selectedBoardAnimal })}>
                Atacar
              </button>
            </>
          )}
          <button className="btn-secondary" onClick={() => act({ type: "RECOVER_DEFESA" })}>
            Recuperar Defesa (2 Recursos)
          </button>
          <button className="btn-primary" onClick={() => act({ type: "END_TURN" })}>
            Encerrar turno
          </button>
        </div>
      )}
    </div>
  );
}

function PlayerBoard({
  label,
  player,
  catalogById,
  mine,
  onAnimalClick,
  onSlotClick,
  selectedBoardAnimal,
  sacrifices,
}: {
  label: string;
  player: MatchState["players"][number];
  catalogById: Record<string, any>;
  mine: boolean;
  onAnimalClick?: (instanceId: string) => void;
  onSlotClick?: (line: "LinhaDeCampo" | "LinhaDeAcao", column: number) => void;
  selectedBoardAnimal?: string | null;
  sacrifices?: string[];
}) {
  return (
    <div className="card-frame p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="font-semibold text-zooni-gold">{label}</p>
        <div className="flex gap-4 text-sm">
          <span>❤️ {player.vida}/20</span>
          <span>🛡️ {player.defesa}/8</span>
          <span>🌿 {player.handRecursos.length} Recursos</span>
        </div>
      </div>

      <p className="text-[10px] text-zinc-400 mb-1">Linha de Ação</p>
      <div className="grid grid-cols-5 gap-1 mb-1">
        {player.board.columns.map((col, i) => (
          <MiniCard
            key={`acao-${i}`}
            cardId={col.linhaDeAcao?.cardId ?? null}
            catalogById={catalogById}
            selected={col.linhaDeAcao?.instanceId === selectedBoardAnimal || (!!col.linhaDeAcao && sacrifices?.includes(col.linhaDeAcao.instanceId))}
            dimmed={col.linhaDeAcao?.tappedForAttackThisTurn}
            onClick={
              mine
                ? col.linhaDeAcao
                  ? () => onAnimalClick?.(col.linhaDeAcao!.instanceId)
                  : () => onSlotClick?.("LinhaDeAcao", i)
                : undefined
            }
          />
        ))}
      </div>
      <p className="text-[10px] text-zinc-400 mb-1">Linha de Campo</p>
      <div className="grid grid-cols-5 gap-1 mb-2">
        {player.board.columns.map((col, i) => (
          <MiniCard
            key={`campo-${i}`}
            cardId={col.linhaDeCampo?.cardId ?? null}
            catalogById={catalogById}
            selected={col.linhaDeCampo?.instanceId === selectedBoardAnimal || (!!col.linhaDeCampo && sacrifices?.includes(col.linhaDeCampo.instanceId))}
            onClick={
              mine
                ? col.linhaDeCampo
                  ? () => onAnimalClick?.(col.linhaDeCampo!.instanceId)
                  : () => onSlotClick?.("LinhaDeCampo", i)
                : undefined
            }
          />
        ))}
      </div>
      <div className="flex gap-4 text-xs text-zinc-400">
        <span>Construções: {player.board.construcoes.filter((c) => c).length}/2</span>
        <span>Deck: {player.deckPrincipal.length}</span>
        <span>Descarte: {player.discardPrincipal.length}</span>
        <span>Mão: {player.hand.length}</span>
      </div>
    </div>
  );
}

function GlobalPanel({ state, catalogById }: { state: MatchState; catalogById: Record<string, any> }) {
  const season = state.global.activeSeasonCardId ? catalogById[state.global.activeSeasonCardId] : null;
  return (
    <div className="card-frame p-3 flex flex-wrap items-center gap-4 justify-center text-sm">
      <span>Rodada {state.global.currentRound}</span>
      {season && (
        <span className="flex items-center gap-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cardImageSrc(season.image)} alt={season.name} className="w-6 h-6 rounded-full object-cover" />
          Estação: {season.name}
        </span>
      )}
      {state.global.activeThreats.map((t) => {
        const c = catalogById[t.cardId];
        return (
          <span key={t.instanceId} className="text-red-300">
            ⚠️ {c?.name ?? t.cardId} ({t.roundsRemaining}r)
          </span>
        );
      })}
      <span className="text-zinc-400">Deck Global: {state.global.deckGlobal.length}</span>
    </div>
  );
}
