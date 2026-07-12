import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { v4 as uuid } from "uuid";
import {
  Match,
  createMatch,
  decideAIAction,
  saveMatch,
  loadMatch,
  mulberry32,
  NewPlayerConfig,
} from "@zooni/engine";
import { MatchMode, PlayerAction } from "@zooni/shared-types";
import { CardsService } from "../cards/cards.service";
import { MatchEntity } from "../matches/entities/match.entity";
import { Turn } from "../matches/entities/turn.entity";
import { ActionEntity } from "../matches/entities/action.entity";

export interface CreateMatchOptions {
  mode: MatchMode;
  player1Id: string;
  player1Name: string;
  player1DeckCardIds: string[];
  player2Id?: string;
  player2Name?: string;
  player2DeckCardIds?: string[];
  aiDifficulty?: "Facil" | "Medio" | "Dificil";
}

/**
 * Mantém as partidas em andamento em memória (uma instância `Match` do
 * motor por matchId) e persiste snapshots no Postgres a cada ação, para que
 * o histórico/replay funcione mesmo após reinício do servidor.
 */
@Injectable()
export class MatchSessionService {
  private sessions = new Map<string, Match>();

  constructor(
    private cardsService: CardsService,
    @InjectRepository(MatchEntity) private matchRepo: Repository<MatchEntity>,
    @InjectRepository(Turn) private turnRepo: Repository<Turn>,
    @InjectRepository(ActionEntity) private actionRepo: Repository<ActionEntity>,
  ) {}

  async createMatch(opts: CreateMatchOptions): Promise<Match> {
    const matchId = uuid();
    const rng = mulberry32(Date.now() ^ Math.floor(Math.random() * 1e9));
    const p1: NewPlayerConfig = {
      playerId: opts.player1Id,
      displayName: opts.player1Name,
      deckPrincipalIds: opts.player1DeckCardIds,
    };
    const isVsAI = opts.mode === "ai";
    const p2: NewPlayerConfig = {
      playerId: isVsAI ? "ai_" + matchId : opts.player2Id!,
      displayName: isVsAI ? `IA (${opts.aiDifficulty ?? "Medio"})` : opts.player2Name ?? "Jogador 2",
      deckPrincipalIds: opts.player2DeckCardIds ?? opts.player1DeckCardIds,
      isAI: isVsAI,
      aiDifficulty: isVsAI ? opts.aiDifficulty ?? "Medio" : undefined,
    };

    const state = createMatch(matchId, opts.mode, p1, p2, this.cardsService.catalog, rng);
    const match = new Match(state, this.cardsService.catalog, rng);
    match.start();
    this.sessions.set(matchId, match);

    await this.matchRepo.save(
      this.matchRepo.create({
        id: matchId,
        mode: opts.mode,
        status: state.status,
        player1Id: opts.player1Id,
        player2Id: isVsAI ? null : opts.player2Id ?? null,
        winnerId: null,
        aiDifficulty: isVsAI ? opts.aiDifficulty ?? "Medio" : null,
        state: saveMatch(state) as any,
      }),
    );

    return match;
  }

  get(matchId: string): Match | undefined {
    return this.sessions.get(matchId);
  }

  async applyAction(matchId: string, playerId: string, action: PlayerAction) {
    const match = this.sessions.get(matchId);
    if (!match) return { success: false, error: "Partida não encontrada (ou não está mais ativa neste servidor)." };
    const result = match.applyAction(playerId, action);
    if (result.success) {
      await this.persist(matchId, playerId, action);
      if (match.state.mode === "ai" && match.state.status === "in_progress") {
        await this.maybeRunAI(match);
      }
    }
    return { success: result.success, error: result.error, state: match.state };
  }

  /** Após a jogada do humano, se for a vez da IA, ela joga automaticamente até devolver o turno. */
  private async maybeRunAI(match: Match): Promise<void> {
    let guard = 0;
    while (match.state.status === "in_progress" && guard < 60) {
      const activePlayer = match.state.players[match.state.activePlayerIndex];
      if (!activePlayer.isAI) break;
      const action = decideAIAction(match.state, this.cardsService.catalog, activePlayer.playerId, activePlayer.aiDifficulty ?? "Medio", match.rng);
      match.applyAction(activePlayer.playerId, action);
      await this.persist(match.state.matchId, activePlayer.playerId, action);
      guard++;
    }
  }

  private async persist(matchId: string, playerId: string, action: PlayerAction): Promise<void> {
    const match = this.sessions.get(matchId);
    if (!match) return;
    await this.matchRepo.update(matchId, {
      status: match.state.status,
      winnerId: match.state.winnerPlayerId,
      state: saveMatch(match.state) as any,
    });
    let turn = await this.turnRepo.findOne({ where: { matchId, turnNumber: match.state.turnNumber } });
    if (!turn) {
      turn = await this.turnRepo.save(this.turnRepo.create({ matchId, turnNumber: match.state.turnNumber, activePlayerId: playerId }));
    }
    await this.actionRepo.save(this.actionRepo.create({ turnId: turn.id, playerId, type: action.type, payload: action as unknown as Record<string, unknown> }));
  }

  async loadFromDb(matchId: string): Promise<Match | undefined> {
    const row = await this.matchRepo.findOne({ where: { id: matchId } });
    if (!row) return undefined;
    const state = loadMatch(row.state as any);
    const rng = mulberry32(42);
    const match = new Match(state, this.cardsService.catalog, rng);
    this.sessions.set(matchId, match);
    return match;
  }
}
