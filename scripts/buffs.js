import { findSong } from "./match.js";

export const ID = "song-buffs";
/** Items that ARE the buff (PF2e/SF2e effects, PF1 buffs), rather than carriers of Active Effects. */
const BUFF_ITEM_TYPES = ["effect", "buff"];

const songOf = doc => doc.flags?.[ID]?.song;
const uniqueActors = list => [...new Map(list.filter(Boolean).map(a => [a.uuid, a])).values()];

/** Every actor that could be holding a song buff. */
function allActors() {
  // Unlinked tokens keep their own copy of the actor. Checking stored data avoids building every one of them.
  const tokens = [...(game.scenes ?? [])].flatMap(s => [...s.tokens])
    .filter(t => !t.actorLink && t.delta?._source?.items?.concat(t.delta._source.effects ?? []).some(songOf));
  return uniqueActors([...game.actors, ...[...game.combats].flatMap(c => [...c.combatants].map(x => x.actor)), ...tokens.map(t => t.actor)]);
}

/** Players' characters and friendly tokens in the active scene whose name contains one of the given names. */
function actorsNamed(names) {
  const wanted = String(names ?? "").split(",").map(n => n.trim().toLowerCase()).filter(Boolean);
  const hit = name => wanted.some(n => String(name ?? "").toLowerCase().includes(n));
  const tokens = [...(game.scenes?.active?.tokens ?? [])]
    .filter(t => (t.disposition === 1 || t.actor?.hasPlayerOwner) && (hit(t.name) || hit(t.actor?.name)));
  return uniqueActors([...[...game.actors].filter(a => a.hasPlayerOwner && hit(a.name)), ...tokens.map(t => t.actor)]);
}

const applied = actor => ({
  ActiveEffect: [...actor.effects].filter(songOf),
  Item: [...actor.items].filter(songOf)
});

/** Who a song affects at the moment it starts. */
export function targetsFor(song, partyMode, party = []) {
  const chosen = partyMode === "chosen";
  if (song.scope === "turn") {
    const actor = game.combat?.combatant?.actor;
    return actor && (chosen ? party.includes(actor.id) : actor.hasPlayerOwner) ? [actor] : [];
  }
  if (song.scope === "named") return actorsNamed(song.names);
  if (chosen) return [...game.actors].filter(a => party.includes(a.id));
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

/** Take off song buffs (sparing one song's, if given) and put new ones on, for everyone at once where Foundry can. */
async function swapBuffs(targets = [], data = {}, exceptSong) {
  const removals = actor => Object.entries(applied(actor))
    .map(([type, docs]) => [type, docs.filter(d => songOf(d) !== exceptSong).map(d => d.id)]).filter(([, ids]) => ids.length);
  const additions = Object.entries(data).filter(([, docs]) => docs.length);
  const actors = uniqueActors([...allActors(), ...targets]);
  const batch = globalThis.foundry?.documents?.modifyBatch; // Foundry 14+
  if (batch) {
    const operations = [
      ...actors.flatMap(parent => removals(parent).map(([documentName, ids]) => ({ action: "delete", documentName, ids, parent }))),
      ...targets.flatMap(parent => additions.map(([documentName, docs]) => ({ action: "create", documentName, data: structuredClone(docs), parent })))
    ];
    if (!operations.length) return;
    try { return void await batch(operations); }
    // One bad character cancels the whole batch, so give the others their buff separately.
    catch (error) { console.warn(`${ID} | Changing everyone at once failed, trying one by one`, error); }
  }
  const results = await Promise.allSettled(actors.map(async actor => {
    for (const [type, ids] of removals(actor)) await actor.deleteEmbeddedDocuments(type, ids);
    if (targets.includes(actor)) for (const [type, docs] of additions) await actor.createEmbeddedDocuments(type, docs);
  }));
  const failed = results.find(r => r.status === "rejected");
  if (failed) throw failed.reason;
}

/** Decides when buffs change, and changes them. */
export class Engine {
  #queue = Promise.resolve();
  #track;            // undefined until first reading, then track id or null
  #fresh = true;
  #last = null;      // last track that was heard: { id, progress, targets }

  /** @param options {{songs(): object[], partyMode(): string, party(): string[], keepOnPause(): boolean, announce(song, item, targets, track), warn(message)}} */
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
  /** Move the current whole-party song onto the party as it is now. */
  refreshParty() {
    return this.#enqueue(async () => {
      if (this.current?.scope !== "party") return;
      const targets = await this.#activate(this.current, { targets: this.#targets(this.current) });
      if (this.#last && this.#track) this.#last.targets = targets;
    });
  }

  #targets(song) { return targetsFor(song, this.options.partyMode(), this.options.party?.()); }

  async #update(track) {
    if (track && !track.playing && this.options.keepOnPause() && track.id === this.#track) return;
    // Only the first try after a reload may adopt buffs; a retry must finish the job.
    const first = this.#fresh;
    this.#fresh = false;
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
    targets ??= this.#targets(song);
    if (!item) {
      await this.#remove();
      this.options.warn(`"${song.title}" has no buff item, or its item was deleted.`);
      return [];
    }
    const data = buffData(item, song);
    if (!data.ActiveEffect.length && !data.Item.length) this.options.warn(`"${item.name}" has no effects on it, so "${song.title}" does nothing.`);
    if (!targets.length) this.options.warn(song.scope === "turn"
      ? `"${song.title}" buffs whoever's turn it is, but it isn't a player character's turn.`
      : song.scope === "named" ? `"${song.title}" found nobody friendly named "${song.names ?? ""}".`
      : `"${song.title}" found no player characters to buff.`);
    this.current = null;
    await swapBuffs(targets, data);
    this.current = song;
    if (targets.length && !resumed) this.options.announce(song, item, targets, track);
    return targets;
  }

  /** Remove song buffs, optionally sparing one song's. */
  async #remove(exceptSong) {
    await swapBuffs([], {}, exceptSong);
    this.current = null;
  }
}
