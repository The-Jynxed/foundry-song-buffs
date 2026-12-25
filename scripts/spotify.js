import { sha256 } from "./sha256.js";

const TOKEN_URL = "https://accounts.spotify.com/api/token";
/** Nothing listens here: the GM copies the address back out of the browser. That works for every hosting setup. */
export const REDIRECT_URI = "http://127.0.0.1:8888/callback";

const base64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const randomString = () => base64url(crypto.getRandomValues(new Uint8Array(48)));

export class NotConnected extends Error {}

/** Read-only Spotify client using Authorization Code + PKCE (no client secret). */
export class Spotify {
  /** @param store {{get(): object, set(value: object): Promise}} browser-local storage for tokens */
  constructor(store) { this.store = store; }

  get connected() { return !!this.store.get().refresh; }
  get clientId() { return this.store.get().clientId ?? ""; }

  /** Begin sign-in and return the URL to open. */
  async begin(clientId) {
    const verifier = randomString(), state = randomString();
    await this.store.set({ ...this.store.get(), clientId, verifier, state });
    return "https://accounts.spotify.com/authorize?" + new URLSearchParams({
      client_id: clientId, response_type: "code", redirect_uri: REDIRECT_URI, state,
      scope: "user-read-currently-playing", code_challenge_method: "S256",
      code_challenge: base64url(sha256(verifier))
    });
  }

  /** Finish sign-in with the address the browser landed on. */
  async finish(address) {
    const { verifier, state, clientId } = this.store.get();
    let params;
    try { params = new URL(address.trim()).searchParams; }
    catch { throw new Error("That isn't a full web address. Copy everything in the address bar."); }
    if (params.get("error")) throw new Error(`Spotify said: ${params.get("error")}`);
    if (!params.get("code")) throw new Error("That address has no sign-in code in it.");
    if (!verifier || params.get("state") !== state) throw new Error("That address is from an older sign-in attempt. Open the sign-in page again.");
    await this.#token({ grant_type: "authorization_code", code: params.get("code"), redirect_uri: REDIRECT_URI, code_verifier: verifier }, clientId);
  }

  async disconnect() { await this.store.set({ clientId: this.clientId }); }

  async #token(body, clientId) {
    const res = await fetch(TOKEN_URL, { method: "POST", body: new URLSearchParams({ ...body, client_id: clientId }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (data.error === "invalid_grant" && body.grant_type === "refresh_token") {
        await this.disconnect();
        throw new NotConnected("Spotify sign-in has expired. Connect again.");
      }
      throw new Error(data.error_description ?? `Spotify sign-in failed (${res.status}).`);
    }
    await this.store.set({
      clientId, access: data.access_token,
      refresh: data.refresh_token ?? this.store.get().refresh,
      expires: Date.now() + (data.expires_in - 60) * 1000
    });
  }

  /** @returns the raw currently-playing response, or null when nothing is playing. */
  async currentlyPlaying(retried = false) {
    const saved = this.store.get();
    if (!saved.refresh) throw new NotConnected("Spotify is not connected.");
    if (Date.now() >= saved.expires) await this.#token({ grant_type: "refresh_token", refresh_token: saved.refresh }, saved.clientId);
    const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers: { Authorization: `Bearer ${this.store.get().access}` }
    });
    if (res.status === 204) return null;
    if (res.status === 401 && !retried) {
      await this.store.set({ ...this.store.get(), expires: 0 });
      return this.currentlyPlaying(true);
    }
    if (!res.ok) {
      const detail = (await res.text().catch(() => "")).slice(0, 200);
      const error = new Error(`Spotify returned ${res.status}. ${detail}`);
      if (res.status === 429) error.retryAfter = Number(res.headers.get("Retry-After")) || 30;
      throw error;
    }
    return res.json();
  }
}
