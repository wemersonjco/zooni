"use client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("zooni_token");
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem("zooni_token", token);
  else window.localStorage.removeItem("zooni_token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Erro ${res.status}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

export const api = {
  register: (data: { email: string; username: string; password: string }) =>
    request<{ accessToken: string; user: any }>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    request<{ accessToken: string; user: any }>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  me: () => request<any>("/users/me"),
  cards: (type?: string) => request<any[]>(`/cards${type ? `?type=${type}` : ""}`),
  collection: () => request<any[]>("/collection"),
  decks: {
    list: () => request<any[]>("/decks"),
    get: (id: string) => request<any>(`/decks/${id}`),
    create: (data: { name: string; cardIds: string[] }) => request<any>("/decks", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: { name: string; cardIds: string[] }) =>
      request<any>(`/decks/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    remove: (id: string) => request<any>(`/decks/${id}`, { method: "DELETE" }),
  },
  matches: {
    create: (data: { mode: string; deckId: string; aiDifficulty?: string }) =>
      request<any>("/matches", { method: "POST", body: JSON.stringify(data) }),
    list: () => request<any[]>("/matches"),
    get: (id: string) => request<any>(`/matches/${id}`),
  },
  rankLeaderboard: () => request<any[]>("/rank/leaderboard"),
  achievements: () => request<any[]>("/achievements"),
};
