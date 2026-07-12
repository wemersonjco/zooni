import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Logger } from "@nestjs/common";
import { MatchSessionService } from "./match-session.service";
import { PlayerAction } from "@zooni/shared-types";
import { env } from "../config/env";

const TURN_TIMER_SECONDS = 90;

/**
 * Gateway de tempo real (Socket.io). Sincroniza o MatchState completo a cada
 * ação — o front-end nunca calcula nada, apenas renderiza o estado recebido
 * (requisito: "toda lógica deve ficar no backend").
 *
 * Suporta: partidas locais/contra IA (mesmo socket controla os 2 lados),
 * multiplayer (2 sockets distintos na mesma "room" = matchId), reconexão
 * automática (o cliente reentra na room e recebe o estado atual via `join`),
 * e cronômetro por turno (timeout server-side finaliza o turno automaticamente).
 */
@WebSocketGateway({ cors: { origin: env.corsOrigin, credentials: true }, namespace: "/game" })
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private logger = new Logger("GameGateway");
  private timers = new Map<string, NodeJS.Timeout>();

  constructor(private sessions: MatchSessionService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Cliente conectado: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Cliente desconectado: ${client.id}`);
    // Reconexão automática: a partida continua viva em memória (MatchSessionService),
    // o cliente só precisa emitir "join" novamente com o mesmo matchId para
    // voltar a receber o estado — nenhuma limpeza destrutiva ocorre aqui.
  }

  @SubscribeMessage("join")
  async onJoin(@MessageBody() data: { matchId: string }, @ConnectedSocket() client: Socket) {
    client.join(data.matchId);
    let match = this.sessions.get(data.matchId);
    if (!match) match = await this.sessions.loadFromDb(data.matchId);
    if (!match) {
      client.emit("error", { message: "Partida não encontrada." });
      return;
    }
    client.emit("state", match.state);
    this.armTurnTimer(data.matchId);
  }

  @SubscribeMessage("action")
  async onAction(@MessageBody() data: { matchId: string; playerId: string; action: PlayerAction }, @ConnectedSocket() client: Socket) {
    const result = await this.sessions.applyAction(data.matchId, data.playerId, data.action);
    if (!result.success) {
      client.emit("actionError", { error: result.error });
      return;
    }
    this.server.to(data.matchId).emit("state", result.state);
    this.armTurnTimer(data.matchId);
  }

  /** Reinicia o cronômetro do turno atual; se estourar, força END_TURN. */
  private armTurnTimer(matchId: string) {
    const existing = this.timers.get(matchId);
    if (existing) clearTimeout(existing);
    const match = this.sessions.get(matchId);
    if (!match || match.state.status !== "in_progress") return;

    match.state.turnStartedAt = new Date().toISOString();
    match.state.turnTimerSeconds = TURN_TIMER_SECONDS;

    const timeout = setTimeout(async () => {
      const current = this.sessions.get(matchId);
      if (!current || current.state.status !== "in_progress") return;
      const activePlayerId = current.state.players[current.state.activePlayerIndex].playerId;
      const result = await this.sessions.applyAction(matchId, activePlayerId, { type: "END_TURN" });
      if (result.success) {
        this.server.to(matchId).emit("state", result.state);
        this.armTurnTimer(matchId);
      }
    }, TURN_TIMER_SECONDS * 1000);
    this.timers.set(matchId, timeout);
  }
}
