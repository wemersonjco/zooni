import { MatchState } from "@zooni/shared-types";

export interface MatchSnapshot {
  version: 1;
  savedAt: string;
  state: MatchState;
}

/** Toda partida deve ser serializável, para permitir replay (requisito do briefing). */
export function saveMatch(state: MatchState): MatchSnapshot {
  return { version: 1, savedAt: new Date().toISOString(), state: JSON.parse(JSON.stringify(state)) };
}

export function loadMatch(snapshot: MatchSnapshot): MatchState {
  return JSON.parse(JSON.stringify(snapshot.state));
}

/** Reconstrói a lista de eventos do log em ordem cronológica — usado pelo
 * replay: o front-end pode "tocar" match.log sequencialmente sobre um
 * MatchState inicial para animar a partida inteira. */
export function replayLogSince(state: MatchState, sinceLogId?: string): MatchState["log"] {
  if (!sinceLogId) return state.log;
  const idx = state.log.findIndex((e) => e.id === sinceLogId);
  return idx === -1 ? state.log : state.log.slice(idx + 1);
}
