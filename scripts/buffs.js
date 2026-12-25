import { findSong } from "./match.js";

export const ID = "song-buffs";
/** Items that ARE the buff (PF2e/SF2e effects, PF1 buffs), rather than carriers of Active Effects. */
const BUFF_ITEM_TYPES = ["effect", "buff"];

const songOf = doc => doc.flags?.[ID]?.song;
const uniqueActors = list => [...new Map(list.filter(Boolean).map(a => [a.uuid, a])).values()];

/** Every actor that could be holding a song buff. */
function allActors() {
  return uniqueActors([...game.actors, ...[...game.combats].flatMap(c => [...c.combatants].map(x => x.actor))]);
}

const applied = actor => ({
  ActiveEffect: [...actor.effects].filter(songOf),
  Item: [...actor.items].filter(songOf)
});

/** Who a song affects at the moment it starts. */
export function targetsFor(song, partyMode) {
  if (song.scope === "turn") {
    const actor = game.combat?.combatant?.actor;
    return actor?.hasPlayerOwner ? [actor] : [];
  }
  if (partyMode === "assigned") return uniqueActors([...game.users].filter(u => !u.isGM).map(u => u.character));
  return [...game.actors].filter(a => a.hasPlayerOwner);
}

/** Plain creation data for a song's buff, grouped by document type. */
export function buffData(item, song) {
  const prepare = (doc, extra) => {
    const data = doc.toObject();
    delete data._id;
    data.flags = { ...data.flags, [ID]: { song: song.id } };
    return Object.assign(data, extra);
  };
  if (BUFF_ITEM_TYPES.includes(item.type)) {
    const data = prepare(item);
    // PF1 makes its own token-icon effect when a buff turns on; copying one would double it.
    if (data.effects) data.effects = data.effects.filter(e => !e.flags?.pf1?.tracker);
    if (item.type === "buff") data.system = { ...data.system, active: true };
    return { ActiveEffect: [], Item: [data] };
  }
  const effects = [...item.effects].filter(e => e.type !== "enchantment");
  return { ActiveEffect: effects.map(e => prepare(e, { disabled: false, origin: item.uuid })), Item: [] };
}

/** Decides when buffs change, and changes them. */
export class Engine {
  #queue = Promise.resolve();
  #track;            // undefined until first reading, then track id or null
  #last = null;      // last track that was heard: { id, progress, targets }

  /** @param options {{songs(): object[], partyMode(): string, keepOnPause(): boolean, announce(song, item, targets, track), warn(message)}} */
  constructor(options) { this.options = options; this.current = null; }

  /** Run changes one at a time so a poll and a button press cannot interleave. */
  #enqueue(fn) {
    const run = this.#queue.then(fn);
    this.#queue = run.catch(() => {});
    return run;
  }

  /** Feed in a reading from Spotify (null = nothing playing). */
  update(track) { return this.#enqueue(() => this.#update(track)); }
  play(song) { return this.#enqueue(() => this.#activate(song)); }
  clear() { return this.#enqueue(() => this.#remove()); }

  async #update(track) {
    if (track && !track.playing && this.options.keepOnPause() && track.id === this.#track) return;
    const first = this.#track === undefined;
    const id = track?.playing ? track.id : null;
    const same = id !== null && this.#last?.id === id;
    // Picking the same song again counts as a fresh start.
    const restarted = same && track.progress < 15000 && track.progress < this.#last.progress - 5000;
    if (id === this.#track && !restarted) {
      if (same) this.#last.progress = track.progress;
      return;
    }
    if (id === null) {
      await this.#remove();
      this.#track = null;
      return;
    }
    const song = findSong(this.options.songs(), track);
    const resumed = same && !restarted ? this.#last.targets : null;
    let targets = [];
    if (song) targets = await this.#activate(song, { track, targets: resumed, adopt: first });
    else await this.#remove();
    // Only recorded on success, so a failed change is retried at the next reading.
    this.#track = id;
    this.#last = { id, progress: track.progress, targets };
  }

  async #activate(song, { track, targets, adopt = false } = {}) {
    const item = song.item ? await fromUuid(song.item) : null;
    const resumed = !!targets;
    if (adopt) {
      // After a reload, keep buffs that are already in place for this song.
      const holders = allActors().filter(a => Object.values(applied(a)).flat().some(d => songOf(d) === song.id));
      if (holders.length) {
        await this.#remove(song.id);
        this.current = song;
        return holders;
      }
    }
    targets ??= targetsFor(song, this.options.partyMode());
    await this.#remove();
    if (!item) {
      this.options.warn(`"${song.title}" has no buff item, or its item was deleted.`);
      return [];
    }
    const data = buffData(item, song);
    if (!data.ActiveEffect.length && !data.Item.length) this.options.warn(`"${item.name}" has no effects on it, so "${song.title}" does nothing.`);
    if (!targets.length) this.options.warn(song.scope === "turn"
      ? `"${song.title}" buffs whoever's turn it is, but it isn't a player's turn.`
      : `"${song.title}" found no player characters to buff.`);
    for (const actor of targets) {
      for (const [type, docs] of Object.entries(data)) if (docs.length) await actor.createEmbeddedDocuments(type, docs);
    }
    this.current = song;
    if (targets.length && !resumed) this.options.announce(song, item, targets, track);
    return targets;
  }

  /** Remove song buffs, optionally sparing one song's. */
  async #remove(exceptSong) {
    for (const actor of allActors()) {
      for (const [type, docs] of Object.entries(applied(actor))) {
        const ids = docs.filter(d => songOf(d) !== exceptSong).map(d => d.id);
        if (ids.length) await actor.deleteEmbeddedDocuments(type, ids);
      }
    }
    this.current = null;
  }
}
