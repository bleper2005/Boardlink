// Lichess Board API client (OAuth2 PKCE, no client registration needed).
// https://lichess.org/api#tag/Board

const HOST = "https://lichess.org";
const CLIENT_ID = "boardlink";
const TOKEN_KEY = "lichess.token";
const VERIFIER_KEY = "lichess.verifier";

function b64url(bytes: Uint8Array): string {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function redirectUri(): string {
  return location.origin + "/";
}

export function token(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(t: string | null): void {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}

/** Send the user to Lichess to approve board play. Returns after navigation starts. */
export async function login(): Promise<void> {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  localStorage.setItem(VERIFIER_KEY, verifier);
  const q = new URLSearchParams({
    response_type: "code",
    client_id: CLIENT_ID,
    redirect_uri: redirectUri(),
    code_challenge_method: "S256",
    code_challenge: b64url(new Uint8Array(digest)),
    scope: "board:play challenge:read challenge:write",
  });
  location.href = `${HOST}/oauth?${q}`;
}

/** Call on startup: finishes the OAuth redirect if there is a ?code in the URL. */
export async function finishLogin(): Promise<boolean> {
  const params = new URLSearchParams(location.search);
  const code = params.get("code");
  if (!code) return false;
  const verifier = sessionStorage.getItem(VERIFIER_KEY) ?? localStorage.getItem(VERIFIER_KEY) ?? "";
  history.replaceState(null, "", location.pathname);
  const res = await fetch(`${HOST}/api/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      redirect_uri: redirectUri(),
      client_id: CLIENT_ID,
    }),
  });
  localStorage.removeItem(VERIFIER_KEY);
  if (!res.ok) throw new Error("Lichess sign-in failed");
  setToken((await res.json()).access_token);
  return true;
}

async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(HOST + path, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, ...(init.headers ?? {}) },
  });
  if (res.status === 401) {
    setToken(null);
    throw new Error("Lichess session expired. Sign in again.");
  }
  return res;
}

async function ok(res: Response): Promise<any> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Lichess error ${res.status}`);
  return body;
}

export async function account(): Promise<{ id: string; username: string }> {
  return ok(await api("/api/account"));
}

export async function logout(): Promise<void> {
  try {
    await api("/api/token", { method: "DELETE" });
  } catch {
    /* already gone */
  }
  setToken(null);
}

/** Read an ndjson stream line by line until aborted or closed. */
export async function stream(path: string, onLine: (obj: any) => void, signal: AbortSignal, init: RequestInit = {}): Promise<void> {
  const res = await api(path, { ...init, signal });
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? `Lichess error ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      let obj: unknown;
      try {
        obj = JSON.parse(line);
      } catch {
        continue; // a damaged line must not end the stream
      }
      onLine(obj);
    }
  }
}

function form(data: Record<string, string | number | boolean>): RequestInit {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(data)) body.set(k, String(v));
  return { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } };
}

export async function challengeAi(level: number, minutes: number, increment: number, color: string): Promise<{ id: string }> {
  return ok(await api("/api/challenge/ai", form({ level, "clock.limit": minutes * 60, "clock.increment": increment, color })));
}

/** Opens a seek; resolves when the seek ends (paired or cancelled via signal). */
export function seek(minutes: number, increment: number, rated: boolean, signal: AbortSignal): Promise<void> {
  return stream("/api/board/seek", () => {}, signal, form({ time: minutes, increment, rated }));
}

export async function move(gameId: string, uci: string): Promise<void> {
  await ok(await api(`/api/board/game/${gameId}/move/${uci}`, { method: "POST" }));
}

export async function action(gameId: string, what: "resign" | "abort" | "draw/yes" | "draw/no" | "claim-victory"): Promise<void> {
  await ok(await api(`/api/board/game/${gameId}/${what}`, { method: "POST" }));
}

export async function playing(): Promise<{ gameId: string; opponent: { username: string } }[]> {
  return (await ok(await api("/api/account/playing"))).nowPlaying ?? [];
}

export async function challengeUser(
  username: string, minutes: number, increment: number, rated: boolean, color: string,
): Promise<{ id: string }> {
  const res = await ok(await api(`/api/challenge/${encodeURIComponent(username)}`,
    form({ "clock.limit": minutes * 60, "clock.increment": increment, rated, color, variant: "standard" })));
  return res.challenge ?? res;
}

export async function challengeReply(id: string, what: "accept" | "decline" | "cancel"): Promise<void> {
  await ok(await api(`/api/challenge/${id}/${what}`, { method: "POST" }));
}
