"use client";

import { io, Socket } from "socket.io-client";
import type { MatchState, PlayerAction } from "@zooni/shared-types";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(`${SOCKET_URL}/game`, { transports: ["websocket"], autoConnect: true });
  }
  return socket;
}

export function joinMatch(matchId: string) {
  getSocket().emit("join", { matchId });
}

export function sendAction(matchId: string, playerId: string, action: PlayerAction) {
  getSocket().emit("action", { matchId, playerId, action });
}

export function onState(cb: (state: MatchState) => void) {
  getSocket().on("state", cb);
  return () => getSocket().off("state", cb);
}

export function onActionError(cb: (err: { error: string }) => void) {
  getSocket().on("actionError", cb);
  return () => getSocket().off("actionError", cb);
}
