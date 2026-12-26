import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { sha256 } from "../scripts/sha256.js";
import { findSong, readPlayback } from "../scripts/match.js";
import { Engine, ID } from "../scripts/buffs.js";
import { Spotify, NotConnected } from "../scripts/spotify.js";

let next = 0;
function actor(name, hasPlayerOwner = true) {
  const a = { id: name, name, uuid: `Actor.${name}`, hasPlayerOwner, effects: [], items: [] };
  const key = { ActiveEffect: "effects", Item: "items" };
  a.createEmbeddedDocuments = async (t, docs) => { a[key[t]].push(...docs.map(d => ({ ...structuredClone(d), id: `d${++next}` }))); };
  a.deleteEmbeddedDocuments = async (t, ids) => { a[key[t]] = a[key[t]].filter(d => !ids.includes(d.id)); };
  return a;
}
const effect = data => ({ ...data, toObject: () => structuredClone({ _id: "x", disabled: true, ...data }) });
const names = a => [...a.effects, ...a.items].map(d => d.name);

function world(extra = {}) {
  const rumi = actor("Rumi"), mira = actor("Mira"), demon = actor("Demon", false);
  const items = {
    gold: { name: "Gold", type: "feat", uuid: "Item.gold", effects: [effect({ name: "Golden Glow" })] },
    down: { name: "Down", type: "effect", uuid: "Item.down", effects: [], toObject: () => ({ _id: "y", name: "Takedown", flags: {} }) }
  };
  globalThis.game = { actors: [rumi, mira, demon], combats: [], users: [{ isGM: true, character: demon }, { character: rumi }], combat: null };
  globalThis.fromUuid = async id => items[id] ?? null;
  const songs = [
    { id: "s1", trackId: "t1", title: "Golden", artist: "HUNTR/X", item: "gold", scope: "party" },
    { id: "s2", trackId: "t2", title: "Takedown", artist: "HUNTR/X", item: "down", scope: "turn" }
  ];
  const log = { announced: [], warned: [] };
  const options = { songs: () => songs, partyMode: () => "owned", keepOnPause: () => false,
    announce: s => log.announced.push(s.id), warn: m => log.warned.push(m), ...extra };
  return { rumi, mira, demon, log, options, engine: new Engine(options) };
}
const at = (id, progress = 1000, playing = true) => ({ id, title: "?", artist: "", playing, progress });
const turn = a => { game.combat = { combatant: { actor: a } }; };

test("sha256 matches node", () => {
  for (const n of [0, 3, 55, 56, 64, 200]) assert.equal(Buffer.from(sha256("a".repeat(n))).toString("hex"), createHash("sha256").update("a".repeat(n)).digest("hex"));
});

test("songs match by id, relinked id, then title and artist", () => {
  const songs = [{ trackId: "a", title: "Golden", artist: "HUNTR/X" }, { trackId: "b", title: "Golden", artist: "Other" }, { trackId: null, title: "", artist: "" }];
  const t = (id, title, artist, linkedId) => ({ id, title, artist, linkedId });
  assert.equal(findSong(songs, t("b", "x", "x")), songs[1]);
  assert.equal(findSong(songs, t("z", "x", "x", "a")), songs[0]);
  assert.equal(findSong(songs, t("z", "golden", "Huntr x")), songs[0]);
  assert.equal(findSong(songs, t("z", "Golden - Remix", "HUNTR/X")), null);
  assert.equal(readPlayback({ is_playing: true, item: null }), null);
});

test("party song buffs players only, and ends with the song", async () => {
  const { rumi, mira, demon, engine, log } = world();
  await engine.update(at("t1"));
  await engine.update(at("t1", 4000));
  assert.deepEqual([names(rumi), names(mira), names(demon)], [["Golden Glow"], ["Golden Glow"], []]);
  assert.equal(rumi.effects[0].disabled, false);
  assert.equal(rumi.effects[0]._id, undefined);
  assert.equal(log.announced.length, 1);
  await engine.update(at("unknown"));
  assert.deepEqual(names(rumi), []);
});

test("changing songs swaps buffs and leaves other effects alone", async () => {
  const { rumi, mira, engine } = world();
  rumi.effects.push({ id: "own", name: "Bless" });
  await engine.update(at("t1"));
  turn(mira);
  await engine.update(at("t2"));
  assert.deepEqual([names(rumi), names(mira)], [["Bless"], ["Takedown"]]);
  assert.equal(mira.items[0].flags[ID].song, "s2");
});

test("turn song: pause and resume keeps the singer, replay moves to the new one", async () => {
  const { rumi, mira, engine, log } = world();
  turn(rumi);
  await engine.update(at("t2", 60000));
  turn(mira);
  await engine.update(at("t2", 60000, false));
  assert.deepEqual(names(rumi), []);
  await engine.update(at("t2", 61000));
  assert.deepEqual([names(rumi), names(mira)], [["Takedown"], []]);
  assert.equal(log.announced.length, 1);
  await engine.update(at("t2", 500));
  assert.deepEqual([names(rumi), names(mira)], [[], ["Takedown"]]);
});

test("turn song on an enemy's turn buffs nobody and warns", async () => {
  const { demon, engine, log } = world();
  turn(demon);
  await engine.update(at("t2"));
  assert.deepEqual(names(demon), []);
  assert.equal(log.warned.length, 1);
});

test("chosen party: only picked characters, for party and turn songs", async () => {
  let party = ["Mira"];
  const { rumi, mira, engine, log } = world({ partyMode: () => "chosen", party: () => party });
  await engine.update(at("t1"));
  assert.deepEqual([names(rumi), names(mira)], [[], ["Golden Glow"]]);
  party = ["Rumi"];
  await engine.refreshParty();
  assert.deepEqual([names(rumi), names(mira)], [["Golden Glow"], []]);
  await engine.update(at("t1", 1000, false));
  await engine.update(at("t1", 2000));
  assert.deepEqual([names(rumi), names(mira)], [["Golden Glow"], []]);
  assert.equal(log.announced.length, 1);
  turn(mira);
  await engine.update(at("t2"));
  assert.deepEqual([names(rumi), names(mira)], [[], []]);
  turn(rumi);
  await engine.update(at("t2", 500));
  await engine.play({ id: "s2", title: "Takedown", item: "down", scope: "turn" });
  assert.deepEqual(names(rumi), ["Takedown"]);
});

test("Foundry 14: one batch swaps everyone, and a refused batch falls back", async t => {
  t.after(() => { delete globalThis.foundry; });
  const { rumi, mira, engine } = world({ partyMode: () => "owned" });
  const batches = [];
  let refuse = false;
  globalThis.foundry = { documents: { modifyBatch: async operations => {
    if (refuse) throw new Error("refused");
    batches.push(operations.map(o => `${o.action} ${o.parent.name}`));
    for (const o of operations) {
      if (o.action === "delete") await o.parent.deleteEmbeddedDocuments(o.documentName, o.ids);
      else await o.parent.createEmbeddedDocuments(o.documentName, o.data);
    }
  } } };
  await engine.update(at("t1"));
  await engine.play({ id: "s3", title: "Takedown", item: "down", scope: "party" });
  assert.deepEqual(batches, [["create Rumi", "create Mira"], ["delete Rumi", "delete Mira", "create Rumi", "create Mira"]]);
  assert.deepEqual([names(rumi), names(mira)], [["Takedown"], ["Takedown"]]);
  refuse = true;
  await engine.play({ id: "s1", title: "Golden", item: "gold", scope: "party" });
  assert.deepEqual([names(rumi), names(mira)], [["Golden Glow"], ["Golden Glow"]]);
  await engine.clear();
  assert.deepEqual([names(rumi), names(mira)], [[], []]);
});

test("named song: friendly matches only, including unlinked tokens, and comes off again", async () => {
  const { rumi, mira, demon, engine, log } = world();
  const token = (name, disposition) => {
    const a = actor(name, false);
    return { name, disposition, actorLink: false, actor: a, delta: { get _source() { return { items: a.items, effects: a.effects }; } } };
  };
  const friend = token("Skeleton Archer", 1), foe = token("Skeleton Lord", -1);
  const scene = { tokens: [friend, foe] };
  game.scenes = Object.assign([scene], { active: scene });
  await engine.play({ id: "s4", title: "Spooky", item: "down", scope: "named", names: "skelet, MIRA" });
  assert.deepEqual([rumi, mira, demon, friend.actor, foe.actor].map(a => names(a).length), [0, 1, 0, 1, 0]);
  await engine.clear();
  assert.deepEqual([names(mira), names(friend.actor)], [[], []]);
  await engine.play({ id: "s5", title: "Nobody", item: "down", scope: "named", names: "" });
  assert.equal(log.warned.length, 1);
});

test("starter songs are unique and well formed", async () => {
  const { PRESETS } = await import("../scripts/presets-pf1.js");
  assert.equal(new Set(PRESETS.map(p => p.key)).size, PRESETS.length);
  for (const p of PRESETS) {
    assert.ok(["party", "turn", "named"].includes(p.scope), p.title);
    assert.equal(!!p.names, p.scope === "named", p.title);
    assert.ok(p.item.system.changes.length + p.item.system.contextNotes.length, p.title);
  }
});

test("keepOnPause holds buffs", async () => {
  const { rumi, engine } = world({ keepOnPause: () => true });
  await engine.update(at("t1"));
  await engine.update(at("t1", 1000, false));
  assert.deepEqual(names(rumi), ["Golden Glow"]);
});

test("reload adopts existing buffs without duplicating or moving them", async () => {
  const { rumi, mira, engine, options, log } = world();
  turn(rumi);
  await engine.update(at("t2"));
  turn(mira);
  await new Engine(options).update(at("t2", 9000));
  assert.deepEqual([names(rumi), names(mira)], [["Takedown"], []]);
  assert.equal(log.announced.length, 1);
});

test("a failed change is retried on the next reading", async () => {
  const { rumi, engine } = world();
  const create = rumi.createEmbeddedDocuments;
  rumi.createEmbeddedDocuments = async () => { throw new Error("offline"); };
  await assert.rejects(engine.update(at("t1")));
  rumi.createEmbeddedDocuments = create;
  await engine.update(at("t1", 4000));
  assert.deepEqual(names(rumi), ["Golden Glow"]);
});

test("spotify: sign in, refresh with rotation, expiry", async () => {
  let saved = {};
  const s = new Spotify({ get: () => saved, set: async v => { saved = v; } });
  const url = new URL(await s.begin("cid"));
  await assert.rejects(s.finish("http://127.0.0.1:8888/callback?code=c&state=wrong"), /older/);
  let replies = [], sent = [];
  globalThis.fetch = async (u, o) => { sent.push([u, o]); return replies.shift(); };
  const json = (b, status = 200) => new Response(JSON.stringify(b), { status });
  replies = [json({ access_token: "A", refresh_token: "R1", expires_in: 3600 })];
  await s.finish(`http://127.0.0.1:8888/callback?code=c&state=${url.searchParams.get("state")}`);
  const verifier = sent[0][1].body.get("code_verifier");
  assert.equal(createHash("sha256").update(verifier).digest("base64url"), url.searchParams.get("code_challenge"));
  replies = [json({}, 401), json({ access_token: "B", refresh_token: "R2", expires_in: 3600 }), new Response(null, { status: 204 })];
  assert.equal(await s.currentlyPlaying(), null);
  assert.equal(saved.refresh, "R2");
  saved.expires = 0;
  replies = [json({ error: "invalid_grant" }, 400)];
  await assert.rejects(s.currentlyPlaying(), NotConnected);
  assert.equal(s.connected, false);
});

test("titles: release details are ignored, different recordings are not", () => {
  const songs = ["Golden|HUNTR/X", "Holding Out for a Hero|Bonnie Tyler", "I'll Be There for You|The Rembrandts", "Into the New World|Girls' Generation", "Takedown|"]
    .map(s => ({ title: s.split("|")[0], artist: s.split("|")[1] }));
  const hit = (title, ...artists) => findSong(songs, { id: "z", title, artist: artists[0], artists })?.title ?? null;
  assert.equal(hit("Golden", "EJAE", "HUNTR/X"), "Golden");
  assert.equal(hit("Golden", "Harry Styles"), null);
  assert.equal(hit("Golden - David Guetta Remix", "HUNTR/X"), null);
  assert.equal(hit("Golden (Instrumental Version)", "HUNTR/X"), null);
  assert.equal(hit("Holding Out for a Hero - From \"Footloose\" Soundtrack", "Bonnie Tyler"), "Holding Out for a Hero");
  assert.equal(hit("I’ll Be There for You (Theme from \"Friends\")", "The Rembrandts"), "I'll Be There for You");
  assert.equal(hit("다시 만난 세계 (Into The New World)", "Girls' Generation"), "Into the New World");
  assert.equal(hit("TAKEDOWN", "Whoever"), "Takedown");
});
