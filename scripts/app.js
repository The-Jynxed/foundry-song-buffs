import { REDIRECT_URI } from "./spotify.js";
import { ID } from "./buffs.js";
import { PRESETS, presetItem } from "./presets-pf1.js";
import { normalize } from "./match.js";

export const esc = text => String(text ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/**
 * Add the starter songs that aren't in the list yet, making their buff items in a folder.
 * Items made earlier are reused, so edits to them are kept.
 */
export async function addStarterSongs(songs, save) {
  const key = s => `${normalize(s.title)}|${normalize(s.artist)}`;
  const have = new Set(songs.map(key));
  const missing = PRESETS.filter(p => !have.has(key(p)));
  if (!missing.length) return 0;
  const made = new Map([...game.items].map(i => [i.flags?.[ID]?.preset, i.uuid]));
  const needed = missing.filter(p => !made.has(p.key));
  if (needed.length) {
    const folder = [...game.folders].find(f => f.type === "Item" && f.name === "Song Buffs")
      ?? await Folder.implementation.create({ name: "Song Buffs", type: "Item", color: "#c837ab" });
    const items = await Item.implementation.createDocuments(needed.map(p => ({ ...presetItem(p, game.system.version), folder: folder.id, flags: { [ID]: { preset: p.key } } })));
    for (const item of items) made.set(item.flags[ID].preset, item.uuid);
  }
  await save([...songs, ...missing.map(p => ({
    id: foundry.utils.randomID(), trackId: null, title: p.title, artist: p.artist, scope: p.scope, names: p.names, item: made.get(p.key) ?? null
  }))]);
  return missing.length;
}

/** Build the page where the GM picks the main characters. */
export function makePartyApp({ engine }) {
  return class SongBuffsParty extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = {
      id: "song-buffs-party", classes: ["song-buffs"], tag: "div",
      window: { title: "Song Buffs: Main Characters", icon: "fa-solid fa-users", resizable: true },
      position: { width: 460, height: 560 },
      actions: {
        saveParty: async function () {
          try {
            const party = [...this.element.querySelectorAll("[name=party]:checked")].map(box => box.value);
            await game.settings.set(ID, "party", party);
            await game.settings.set(ID, "partyMode", "chosen");
            this.close();
            await engine.refreshParty();
            ui.notifications.info(`Songs now buff ${party.length} main character${party.length === 1 ? "" : "s"}.`);
          } catch (error) { console.error(`${ID} |`, error); ui.notifications.error(error.message); }
        }
      }
    };

    async _renderHTML() {
      const party = game.settings.get(ID, "party");
      const players = [...game.users].filter(u => !u.isGM);
      const rows = [...game.actors].filter(a => a.hasPlayerOwner || party.includes(a.id))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(a => {
          const owners = players.filter(u => a.testUserPermission(u, "OWNER")).map(u => u.name).join(", ");
          return `<label class="pick"><input type="checkbox" name="party" value="${esc(a.id)}" ${party.includes(a.id) ? "checked" : ""}>
            <img src="${esc(a.img)}" alt=""><span>${esc(a.name)}</span><small>${esc(owners)}</small></label>`;
        });
      return `<p>Tick the main characters. Songs will buff only them, not familiars, summons or storage.</p>
        ${rows.join("") || "<p>No player owns a character yet.</p>"}
        <div class="bar save"><button type="button" data-action="saveParty">Save</button></div>`;
    }

    _replaceHTML(result, content) { content.innerHTML = result; }
  };
}

/** Build the GM window class. Deferred so Foundry's globals exist. */
export function makeApp({ spotify, engine, status, refreshNow, openParty }) {
  const songs = () => foundry.utils.deepClone(game.settings.get(ID, "songs"));
  const save = list => game.settings.set(ID, "songs", list);
  const attempt = fn => async function (event, target) {
    try { await fn.call(this, event, target); }
    catch (error) { console.error(`${ID} |`, error); ui.notifications.error(error.message); }
    this.render();
  };
  const rowId = target => target.closest("[data-song]").dataset.song;

  return class SongBuffsApp extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = {
      id: "song-buffs", classes: ["song-buffs"], tag: "div",
      window: { title: "Song Buffs", icon: "fa-solid fa-music", resizable: true },
      position: { width: 720, height: 600 },
      actions: {
        signIn: attempt(async function () {
          const clientId = this.element.querySelector("[name=clientId]").value.trim();
          if (!clientId) throw new Error("Paste your Spotify Client ID first.");
          // Opened before the await so popup blockers see it as part of the click.
          const tab = window.open("about:blank", "_blank");
          const url = await spotify.begin(clientId);
          if (tab) tab.location.href = url;
          else this.signInUrl = url;
        }),
        finish: attempt(async function () {
          await spotify.finish(this.element.querySelector("[name=address]").value);
          this.signInUrl = null;
          ui.notifications.info("Spotify connected.");
          refreshNow();
        }),
        disconnect: attempt(async () => { await spotify.disconnect(); await engine.clear(); }),
        addPlaying: attempt(async () => {
          if (!status.track) throw new Error("Nothing is playing on Spotify right now.");
          const { id, title, artist } = status.track;
          const list = songs();
          if (list.some(s => s.trackId === id)) throw new Error(`"${title}" is already in the list.`);
          await save([...list, { id: foundry.utils.randomID(), trackId: id, title, artist, item: null, scope: "party" }]);
        }),
        addBlank: attempt(() => save([...songs(), { id: foundry.utils.randomID(), trackId: null, title: "", artist: "", item: null, scope: "party" }])),
        starter: attempt(async () => {
          const count = await addStarterSongs(songs(), save);
          ui.notifications.info(count ? `Added ${count} songs. Their buffs are in the Song Buffs item folder.` : "All the starter songs are already here.");
        }),
        remove: attempt((event, target) => save(songs().filter(s => s.id !== rowId(target)))),
        play: attempt((event, target) => engine.play(songs().find(s => s.id === rowId(target)))),
        clear: attempt(() => engine.clear()),
        party: () => openParty(),
        openItem: attempt(async (event, target) => {
          const item = await fromUuid(songs().find(s => s.id === rowId(target)).item);
          if (!item) throw new Error("That item no longer exists.");
          item.sheet.render(true);
        })
      }
    };

    async _renderHTML() {
      const rows = await Promise.all(songs().map(async s => {
        const item = s.item ? await fromUuid(s.item) : null;
        return `<tr data-song="${esc(s.id)}" class="${engine.current?.id === s.id ? "active" : ""}">
          <td><input type="text" data-field="title" value="${esc(s.title)}" placeholder="Song title" aria-label="Song title">
              <input type="text" data-field="artist" value="${esc(s.artist)}" placeholder="Artist (optional)" aria-label="Artist"></td>
          <td class="drop">${item ? `<a data-action="openItem"><img src="${esc(item.img)}" alt=""> ${esc(item.name)}</a>` : s.item ? "Item deleted. Drop a new one" : "Drop an item here"}</td>
          <td><select data-field="scope" aria-label="Who gets the buff">
            <option value="party" ${s.scope === "party" ? "selected" : ""}>Whole party</option>
            <option value="turn" ${s.scope === "turn" ? "selected" : ""}>Whoever's turn it is</option>
            <option value="named" ${s.scope === "named" ? "selected" : ""}>Only certain names</option></select>
            ${s.scope === "named" ? `<input type="text" data-field="names" value="${esc(s.names)}" placeholder="Names, with commas" aria-label="Names that get the buff">` : ""}</td>
          <td class="controls"><button type="button" data-action="play" title="Apply now, without Spotify" aria-label="Apply now"><i class="fa-solid fa-play"></i></button>
              <button type="button" data-action="remove" title="Remove from list" aria-label="Remove from list"><i class="fa-solid fa-trash"></i></button></td></tr>`;
      }));
      const connection = spotify.connected
        ? `<div class="bar"><span class="now">${esc(status.text)}</span><button type="button" data-action="disconnect">Disconnect</button></div>`
        : `<ol class="setup">
            <li>In the Spotify developer dashboard, create an app with the Web API ticked and this redirect URI: <code>${REDIRECT_URI}</code></li>
            <li>Paste its Client ID and sign in with the account hosting the Jam.
              <div class="bar"><input type="text" name="clientId" value="${esc(spotify.clientId)}" placeholder="Client ID"><button type="button" data-action="signIn">Open sign-in</button></div>
              ${this.signInUrl ? `<a href="${esc(this.signInUrl)}" target="_blank" rel="noopener">Open the sign-in page</a>` : ""}</li>
            <li>Spotify then sends you to a page that won't load. That's expected. Copy its whole address and paste it here.
              <div class="bar"><input type="text" name="address" placeholder="${REDIRECT_URI}?code=..."><button type="button" data-action="finish">Connect</button></div></li></ol>`;
      return `${connection}
        <table><thead><tr><th>Song</th><th>Buff item</th><th>Who</th><th></th></tr></thead>
        <tbody>${rows.join("") || `<tr><td colspan="4">No songs yet. Play one on Spotify, then choose Add playing song.</td></tr>`}</tbody></table>
        <div class="bar"><button type="button" data-action="addPlaying">Add playing song</button>
        <button type="button" data-action="addBlank">Add by title</button>
        ${game.system.id === "pf1" ? `<button type="button" data-action="starter">Add starter songs</button>` : ""}
        <button type="button" data-action="party">Main characters</button>
        <button type="button" data-action="clear">Clear buffs now</button></div>`;
    }

    _replaceHTML(result, content) { content.innerHTML = result; }

    _onFirstRender(context, options) {
      super._onFirstRender?.(context, options);
      const root = this.element;
      const edit = async (id, changes) => {
        const list = songs();
        Object.assign(list.find(s => s.id === id), changes);
        await save(list);
      };
      root.addEventListener("change", async event => {
        const { field } = event.target.dataset;
        if (!field) return;
        const changes = { [field]: event.target.value };
        // A retyped title names a different song, so stop matching the old track.
        if (field === "title" || field === "artist") changes.trackId = null;
        await edit(rowId(event.target), changes);
        if (field === "scope") this.render(); // shows or hides the names box
      });
      root.addEventListener("dragover", event => { if (event.target.closest(".drop")) event.preventDefault(); });
      root.addEventListener("drop", async event => {
        if (!event.target.closest(".drop")) return;
        event.preventDefault();
        let data = {};
        try { data = JSON.parse(event.dataTransfer.getData("text/plain")); } catch { /* not a Foundry drag */ }
        if (data.type !== "Item" || !data.uuid) return ui.notifications.warn("Drop an Item from the sidebar or a compendium.");
        await edit(rowId(event.target), { item: data.uuid });
        this.render();
      });
    }

    /** Update the now-playing line without redrawing fields someone is typing in. */
    showStatus() {
      const line = this.element?.querySelector(".now");
      if (line) line.textContent = status.text;
      for (const row of this.element?.querySelectorAll("[data-song]") ?? []) row.classList.toggle("active", row.dataset.song === engine.current?.id);
    }
  };
}
