import { MatchLogEntry, MatchState } from "@zooni/shared-types";
import { newId } from "./util";

/**
 * Log de partida — registra absolutamente tudo (compra, ataque, movimento,
 * sacrifício, mudança de estação, evento global, dano, cura, vitória/derrota)
 * conforme exigido. O log é parte do MatchState e é serializado junto com a
 * partida, permitindo replay completo.
 */
export function logEvent(
  match: MatchState,
  type: MatchLogEntry["type"],
  message: string,
  playerId: string | null = null,
  data?: Record<string, unknown>,
): void {
  match.log.push({
    id: newId("log"),
    timestamp: new Date().toISOString(),
    round: match.global.currentRound,
    turnNumber: match.turnNumber,
    playerId,
    type,
    message,
    data,
  });
}
