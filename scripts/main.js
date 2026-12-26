import { ID, Engine } from "./buffs.js";
import { Spotify, NotConnected } from "./spotify.js";
import { readPlayback } from "./match.js";
import { esc, makeApp, makePartyApp } from "./app.js";

const POLL_MS = 3000;
const status = { track: null, text: "Checking Spotify..." };
let app, tick = () => {};

const spotify = new Spotify({
  get: () => game.settings.get(ID, "auth"),
  set: value => game.settings.set(ID, "auth", value)
});

const engine = new Engine({
  songs: () => game.settings.get(ID, "songs"),
  partyMode: () => game.settings.get(ID, "partyMode"),
  party: () => game.settings.get(ID, "party"),
  keepOnPause: () => game.settings.get(ID, "keepOnPause"),
  warn: message => ui.notifications.warn(`Song Buffs: ${message}`),
  announce: (song, item, targets, track) => {
    if (!game.settings.get(ID, "announce")) return;
    const art = track?.art ? `<img src="${esc(track.art)}" alt="">` : "";
    // Only the starter buffs have descriptions known to be short enough for a chat card.
    const rules = item.flags?.[ID]?.preset ? item.system?.description?.value ?? "" : "";
    ChatMessage.create({ content: `<div class="song-buffs-card">${art}<div><strong>♪ ${esc(song.title)}</strong>
      <div>${esc(item.name)}: ${targets.map(a => esc(a.name)).join(", ")}</div>${rules}</div></div>` })
      .catch(error => console.error(`${ID} |`, error));
  }
});

Hooks.once("init", () => {
  const register = (key, data) => game.settings.register(ID, key, data);
  // Client scope keeps the Spotify tokens in this browser; world settings are sent to every player.
  register("auth", { scope: "client", config: false, type: Object, default: {} });
  register("songs", { scope: "world", config: false, type: Array, default: [] });
  register("partyMode", {
    name: "Who counts as the party", scope: "world", config: true, type: String, default: "owned",
    hint: "Who songs can buff. Pick the main characters with the Choose main characters button.",
    choices: { owned: "Every actor a player owns, including companions", assigned: "Only each player's assigned character", chosen: "Only the main characters the GM picked" }
  });
  register("party", { scope: "world", config: false, type: Array, default: [] });
  register("keepOnPause", { name: "Keep buffs while paused", scope: "world", config: true, type: Boolean, default: false });
  register("announce", { name: "Announce songs in chat", scope: "world", config: true, type: Boolean, default: true });

  const PartyApp = makePartyApp({ engine });
  const App = makeApp({ spotify, engine, status, refreshNow: () => tick(), openParty: () => new PartyApp().render({ force: true }) });
  game.settings.registerMenu(ID, "partyMenu", {
    name: "Main characters", label: "Choose main characters", icon: "fa-solid fa-users", restricted: true, type: PartyApp
  });
  game.settings.registerMenu(ID, "menu", {
    name: "Songs and Spotify", label: "Open Song Buffs", icon: "fa-solid fa-music", restricted: true,
    type: class extends App { constructor(options) { super(options); app = this; } }
  });
  game.modules.get(ID).api = { open: () => (app ??= new App()).render({ force: true }), engine };
});

Hooks.once("ready", () => {
  if (!game.user.isGM) return;
  let busy = false, waitUntil = 0, failures = 0;
  tick = async () => {
    if (busy || !spotify.connected || Date.now() < waitUntil) return;
    busy = true;
    try {
      const track = readPlayback(await spotify.currentlyPlaying());
      status.track = track;
      status.text = track ? `${track.playing ? "Playing" : "Paused"}: ${track.title}${track.artist ? ` by ${track.artist}` : ""}` : "Nothing playing";
      await engine.update(track);
      failures = 0;
    } catch (error) {
      // Buffs stay as they are through a hiccup; only a lasting problem is worth a popup.
      console.warn(`${ID} |`, error);
      status.text = error.message;
      waitUntil = Date.now() + (error.retryAfter ?? 0) * 1000;
      if (++failures === 3 || error instanceof NotConnected) ui.notifications.error(`Song Buffs: ${error.message}`);
    } finally { busy = false; }
    app?.showStatus();
  };
  // Browsers slow page timers to once a minute behind other windows; worker timers keep going.
  const code = new Blob([`setInterval(() => postMessage(0), ${POLL_MS})`], { type: "text/javascript" });
  const timer = new Worker(URL.createObjectURL(code));
  timer.onmessage = () => tick();
  tick();
});
