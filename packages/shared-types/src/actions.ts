/**
 * Ações que um jogador (humano, IA, ou cliente remoto) pode enviar ao motor.
 * O motor é a única fonte de verdade: o front-end nunca calcula o resultado,
 * apenas envia a intenção e renderiza o novo MatchState devolvido.
 */
export type PlayerAction =
  | { type: "DRAW_CARD" }
  | { type: "PLAY_ANIMAL"; handInstanceId: string; line: "LinhaDeCampo" | "LinhaDeAcao"; column: number; sacrificeInstanceIds: string[] }
  | { type: "PLAY_CONSTRUCTION"; handInstanceId: string; slot: number }
  | { type: "ACTIVATE_CONSTRUCTION"; instanceId: string }
  | { type: "MOVE_ANIMAL"; instanceId: string }
  | { type: "ATTACK"; instanceId: string }
  | { type: "RECOVER_DEFESA" }
  | { type: "END_ACOES_PHASE" }
  | { type: "END_TURN" }
  | { type: "CONCEDE" };

export interface ActionResult {
  success: boolean;
  error?: string;
}
