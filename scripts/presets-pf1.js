/**
 * Starter songs for Pathfinder 1e.
 * UP follows Inspire Courage: +1, then +2 at level 5, +3 at 11, +4 at 17.
 */
export const UP = "1 + floor((@attributes.hd.total + 1) / 6)";
const UP1 = "2 + floor((@attributes.hd.total + 1) / 6)";
const UPTEXT = "+1 (+2 at level 5, +3 at 11, +4 at 17)";
const UP1TEXT = "+2 (+3 at level 5, +4 at 11, +5 at 17)";
const FIENDS = "evil outsiders and undead";

const holy = dice => ["effect", `+[[${dice}]] holy damage against ${FIENDS}`];
const fear = n => ["allSavingThrows", `+[[${n}]] morale against fear`];
const death = n => ["allSavingThrows", `+[[${n}]] against fear and death effects`];
const charm = n => ["allSavingThrows", `+[[${n}]] morale against charm and compulsion`];

/** Who is "party", "turn", or "named:" and part of a name. [title, artist, buff name, icon, who, changes [formula, target, type], notes [target, text], rules text] */
const rows = [
  // From the movie
  ["Golden", "HUNTR/X", "Golden Honmoon", "magic/light/explosion-star-glow-yellow", "party",
    [[UP, "ac", "sacred"], [UP, "allSavingThrows", "sacred"]], [],
    `The Honmoon shines. ${UPTEXT} sacred bonus to AC and all saves.`],
  ["How It's Done", "HUNTR/X", "How It's Done", "skills/melee/swords-triple-orange", "party",
    [[UP, "attack", "morale"], [UP, "damage", "morale"]], [],
    `Show them. ${UPTEXT} morale bonus to attack and damage.`],
  ["Takedown", "", "Takedown", "skills/melee/strike-sword-slashing-red", "party",
    [[UP, "attack", "competence"], ["2", "cmb", "competence"]], [holy("1d6")],
    `${UPTEXT} competence bonus to attack, +2 competence to CMB, and weapon hits deal +1d6 holy damage to ${FIENDS}.`],
  ["What It Sounds Like", "HUNTR/X", "Every Voice, Scars and All", "magic/light/beam-rays-magenta-large", "party",
    [[UP1, "attack", "luck"], [UP1, "allSavingThrows", "luck"]], [holy("2d6")],
    `The finale. ${UP1TEXT} luck bonus to attack and all saves, and weapon hits deal +2d6 holy damage to ${FIENDS}.`],
  ["Free", "EJAE", "Free", "skills/movement/feet-winged-boots-blue", "party",
    [["10", "landSpeed", "enh"], ["4", "concentration", "morale"]], [charm(4), ["cmd", "+[[4]] morale against grapple"]],
    "+10 ft. land speed, +4 morale to concentration, +4 morale on saves against charm and compulsion, and +4 morale to CMD against grapples."],
  ["Soda Pop", "Saja Boys", "Dangerously Catchy", "magic/control/hypnosis-mesmerism-swirl", "party",
    [["4", "chaSkills", "competence"], ["10", "landSpeed", "enh"], ["-1", "will", "untyped"]], [],
    "A demon's earworm. +4 competence to Charisma skills and +10 ft. land speed, but -1 on Will saves."],
  ["Your Idol", "Saja Boys", "Your Idol", "creatures/unholy/demons-horned-glowing-pink", "party",
    [[UP1, "damage", "profane"], ["1", "dc", "profane"], ["-2", "will", "untyped"]], [],
    `Power with a price. ${UP1TEXT} profane bonus to damage and +1 to save DCs, but -2 on Will saves.`],
  ["Strategy", "TWICE", "Strategy", "sundries/gaming/chess-knight-white", "party",
    [["4", "init", "competence"], [UP, "skills", "competence"]], [],
    `Always three moves ahead. +4 competence to initiative and ${UPTEXT} competence to all skills.`],

  // Saving the world
  ["Holding Out for a Hero", "Bonnie Tyler", "The Hero Arrives", "skills/melee/maneuver-greatsword-yellow", "turn",
    [[UP1, "attack", "morale"], [UP1, "damage", "morale"], ["10", "landSpeed", "enh"]], [],
    `Solo. ${UP1TEXT} morale bonus to attack and damage, and +10 ft. land speed.`],
  ["Eye of the Tiger", "Survivor", "Eye of the Tiger", "skills/melee/unarmed-punch-fist", "turn",
    [[UP1, "mattack", "competence"], ["4", "critConfirm", "competence"], ["2", "init", "competence"]], [],
    `Solo. ${UP1TEXT} competence bonus to melee attacks, +4 to confirm criticals, +2 to initiative.`],
  ["We Are the Champions", "Queen", "Champions of the World", "commodities/currency/coins-crown-stack-gold", "party",
    [[UP, "allSavingThrows", "morale"], [UP, "allChecks", "morale"], [UP, "skills", "morale"]], [],
    `${UPTEXT} morale bonus to all saves, skill checks and ability checks.`],
  ["Don't Stop Believin'", "Journey", "Don't Stop Believin'", "magic/light/light-lantern-lit-white", "party",
    [[UP, "will", "morale"], [UP, "fort", "morale"]], [fear(4)],
    `${UPTEXT} morale bonus to Will and Fortitude saves, or +4 against fear.`],
  ["Warriors", "Imagine Dragons", "Built This Town", "skills/melee/weapons-crossed-swords-white-blue", "party",
    [[UP, "wattack", "morale"], ["2", "cmd", "morale"], ["2", "cmb", "morale"]], [],
    `${UPTEXT} morale bonus to weapon attacks, +2 morale to CMB and CMD.`],
  ["Immortals", "Fall Out Boy", "Immortals", "magic/life/ankh-gold-blue", "party",
    [["2 * @attributes.hd.total", "mhp", "untyped"], [UP, "fort", "morale"]], [],
    `Gain extra hit points equal to twice your level, and ${UPTEXT} morale on Fortitude saves. The extra hit points leave when the song does.`],
  ["Centuries", "Fall Out Boy", "Remember Me", "skills/melee/sword-twirl-orange", "turn",
    [["4", "critConfirm", "morale"], [UP1, "damage", "luck"]], [],
    `Solo. +4 morale to confirm criticals and ${UP1TEXT} luck bonus to damage.`],
  ["Titanium", "David Guetta", "Titanium", "magic/defensive/shield-barrier-blue", "party",
    [[UP1, "nac", "enh"], ["2", "cmd", "morale"]], [],
    `Fire away. ${UP1TEXT} enhancement bonus to natural armor and +2 morale to CMD.`],
  ["Unstoppable", "Sia", "Unstoppable", "skills/movement/figure-running-gray", "turn",
    [["20", "landSpeed", "enh"], ["4", "cmb", "morale"], ["4", "cmd", "morale"]], [],
    "Solo. +20 ft. land speed and +4 morale to CMB and CMD."],
  ["Hero", "Skillet", "I Need a Hero", "magic/holy/angel-winged-humanoid-blue", "party",
    [[UP, "attack", "sacred"], [UP, "will", "sacred"]], [holy("1d6")],
    `${UPTEXT} sacred bonus to attack and Will saves, and weapon hits deal +1d6 holy damage to ${FIENDS}.`],

  // Battling demons
  ["Demons", "Imagine Dragons", "Where My Demons Hide", "magic/unholy/silhouette-robe-evil-glow", "party",
    [["4", "skill.stealth", "competence"], ["4", "skill.bluff", "competence"], [UP, "will", "resist"]], [],
    `Hide the marks. +4 competence to Stealth and Bluff, and ${UPTEXT} resistance bonus to Will saves.`],
  ["Monster", "Skillet", "Feel Like a Monster", "magic/control/fear-fright-monster-grin-red-orange", "turn",
    [["4", "str", "morale"], ["4", "con", "morale"], ["-2", "ac", "untyped"]], [],
    "Solo. Let the demon half out: +4 morale to Strength and Constitution, -2 AC. Doesn't stack with rage."],
  ["Bring Me to Life", "Evanescence", "Wake Me Up Inside", "magic/life/heart-glowing-red", "party",
    [["@attributes.hd.total", "mhp", "untyped"]], [["allSavingThrows", "+[[4]] sacred against death effects, energy drain and sleep"]],
    "Gain extra hit points equal to your level, and +4 sacred on saves against death effects, energy drain and sleep. The extra hit points leave when the song does."],
  ["Thriller", "Michael Jackson", "Creature of the Night", "magic/death/hand-dirt-undead-zombie", "party",
    [["4", "skill.intimidate", "competence"], ["2", "ref", "dodge"]], [fear(4)],
    "+4 competence to Intimidate, +2 dodge on Reflex saves, and +4 morale on saves against fear."],
  ["The Devil Went Down to Georgia", "The Charlie Daniels Band", "Best There's Ever Been", "tools/instruments/megaphone", "turn",
    [["5", "chaSkills", "competence"], ["2", "dc", "luck"]], [["skills", "+[[5]] luck on opposed checks and wagers against fiends"]],
    "Solo. +5 competence to Charisma skills (including Perform), +2 luck to save DCs, and +5 luck on opposed checks against fiends."],
  ["Highway to Hell", "AC/DC", "Highway to Hell", "magic/fire/flame-burning-earth-orange", "party",
    [["20", "landSpeed", "enh"]], [["effect", "+[[1d6]] fire damage"], ["allSavingThrows", "+[[4]] resistance against fire"]],
    "+20 ft. land speed, weapon hits deal +1d6 fire damage, and +4 resistance on saves against fire."],
  ["Ghostbusters", "Ray Parker Jr.", "Who You Gonna Call", "magic/death/undead-ghosts-trio-blue", "party",
    [["4", "skill.knowledge.religion", "competence"]], [fear(4), ["effect", "+[[2d6]] force damage against incorporeal creatures and undead"]],
    "+4 competence to Knowledge (religion), +4 morale on saves against fear, and weapon hits deal +2d6 force damage to undead and incorporeal creatures."],
  ["Abracadabra", "Lady Gaga", "Abracadabra", "magic/control/hypnosis-mesmerism-eye", "party",
    [["1", "dc", "luck"], ["1", "cl", "luck"], ["2", "concentration", "luck"]], [],
    "+1 luck to save DCs and caster level, and +2 luck to concentration."],
  ["Disturbia", "Rihanna", "Disturbia", "magic/control/fear-fright-monster-grin-purple-blue", "party",
    [["4", "skill.intimidate", "competence"], ["4", "skill.senseMotive", "insight"]], [["allSavingThrows", "+[[4]] insight against illusions and mind-affecting effects"]],
    "+4 competence to Intimidate, +4 insight to Sense Motive, and +4 insight on saves against illusions and mind-affecting effects."],

  // Friendship
  ["With a Little Help from My Friends", "The Beatles", "A Little Help", "skills/social/diplomacy-unity-alliance", "party",
    [[UP, "skills", "luck"]], [["skills", "Aid Another gives +[[4]] instead of +2"], ["attack", "Aid Another gives +[[4]] instead of +2"]],
    `${UPTEXT} luck bonus to all skills, and Aid Another gives +4 instead of +2.`],
  ["You've Got a Friend in Me", "Randy Newman", "Friend in Me", "skills/social/diplomacy-handshake-yellow", "party",
    [[UP, "allSavingThrows", "morale"]], [["ac", "+[[2]] dodge while adjacent to an ally"]],
    `${UPTEXT} morale bonus to all saves, and +2 dodge to AC while next to an ally.`],
  ["Lean on Me", "Bill Withers", "Lean on Me", "magic/life/heart-hand-gold-green-light", "party",
    [[UP1, "fort", "morale"], [UP1, "will", "morale"]], [],
    `${UP1TEXT} morale bonus to Fortitude and Will saves.`],
  ["Count on Me", "Bruno Mars", "Count on Me", "skills/social/diplomacy-handshake-blue", "party",
    [["2", "ac", "dodge"]], [["attack", "Flanking gives +[[4]] instead of +2"]],
    "+2 dodge to AC, and flanking gives +4 instead of +2."],
  ["I'll Be There for You", "The Rembrandts", "I'll Be There for You", "magic/defensive/barrier-shield-dome-pink", "party",
    [["4", "init", "morale"], ["10", "landSpeed", "enh"]], [],
    "Get there in time. +4 morale to initiative and +10 ft. land speed."],
  ["We Are Family", "Sister Sledge", "We Are Family", "skills/social/diplomacy-peace-alliance", "party",
    [[UP, "attack", "morale"], [UP, "ac", "dodge"]], [],
    `${UPTEXT} morale bonus to attack and the same dodge bonus to AC.`],
  ["Wannabe", "Spice Girls", "Friendship Never Ends", "magic/life/crosses-trio-red", "party",
    [["4", "skill.diplomacy", "morale"], [UP, "damage", "morale"]], [charm(4)],
    `+4 morale to Diplomacy, ${UPTEXT} morale to damage, and +4 morale on saves against charm and compulsion.`],
  ["Stand by Me", "Ben E. King", "Stand by Me", "magic/defensive/shield-barrier-deflect-teal", "party",
    [[UP, "ac", "deflection"]], [fear(4)],
    `${UPTEXT} deflection bonus to AC, and +4 morale on saves against fear.`],

  // K-pop stage set
  ["How You Like That", "BLACKPINK", "Comeback Stage", "skills/melee/sword-engraved-glow-purple", "turn",
    [[UP1, "attack", "luck"], [UP1, "allSavingThrows", "luck"]], [],
    `Solo. ${UP1TEXT} luck bonus to attack and all saves. Best sung after taking a big hit.`],
  ["Pink Venom", "BLACKPINK", "Pink Venom", "magic/death/skull-weapon-staff-glow-pink", "party",
    [["4", "critConfirm", "competence"]], [["effect", "+[[1d6]] acid damage"]],
    "Weapon hits deal +1d6 acid damage, and +4 competence to confirm criticals."],
  ["Dynamite", "BTS", "Light It Up Like Dynamite", "magic/fire/explosion-fireball-large-red-orange", "party",
    [[UP, "sdamage", "morale"], ["2", "ref", "morale"]], [["effect", "+[[1d6]] fire damage"]],
    `Attacks and damaging spells deal +1d6 fire damage. ${UPTEXT} morale to spell damage and +2 morale to Reflex saves.`],
  ["God's Menu", "Stray Kids", "Cooking Like a Chef", "magic/fire/flame-burning-hand-orange", "party",
    [["2", "str", "alchemical"], ["2", "dex", "alchemical"], ["2", "con", "alchemical"]], [],
    "+2 alchemical bonus to Strength, Dexterity and Constitution."],
  ["ANTIFRAGILE", "LE SSERAFIM", "Antifragile", "magic/defensive/armor-shield-barrier-steel", "party",
    [[UP, "nac", "enh"], [UP, "fort", "morale"], ["2", "cmd", "morale"]], [],
    `${UPTEXT} enhancement to natural armor and morale to Fortitude saves, and +2 morale to CMD.`],
  ["Supernova", "aespa", "Supernova", "magic/light/explosion-star-large-orange-purple", "party",
    [["1", "cl", "morale"], [UP, "sdamage", "luck"]], [["effect", "+[[1d6]] force damage"]],
    `+1 morale to caster level, ${UPTEXT} luck to spell damage, and attacks deal +1d6 force damage.`],
  ["Into the New World", "Girls' Generation", "Into the New World", "magic/light/beam-rays-yellow-blue", "party",
    [[UP, "allSavingThrows", "sacred"], ["10", "landSpeed", "enh"]], [fear(4)],
    `${UPTEXT} sacred bonus to all saves, +10 ft. land speed, and +4 morale on saves against fear.`],
  ["Feel Special", "TWICE", "Feel Special", "magic/life/heart-shadow-red", "turn",
    [["4", "cha", "morale"], [UP1, "allSavingThrows", "morale"]], [],
    `Solo. +4 morale to Charisma and ${UP1TEXT} morale bonus to all saves.`],
  ["I AM", "IVE", "Fly Like a Butterfly", "skills/movement/feet-winged-boots-glowing-yellow", "party",
    [["10", "skill.acrobatics", "enh"], ["2", "ac", "dodge"]], [],
    "+10 enhancement to Acrobatics and +2 dodge to AC."],

  // Rock, singalongs and the restless dead
  ["Livin' On A Prayer", "Bon Jovi", "Halfway There", "magic/light/light-lantern-lit-white", "party",
    [["@attributes.hd.total", "mhp", "untyped"], [UP, "will", "sacred"]], [],
    `Gain extra hit points equal to your level, and ${UPTEXT} sacred on Will saves. The extra hit points leave when the song does.`],
  ["Bohemian Rhapsody", "Queen", "Bohemian Rhapsody", "tools/instruments/megaphone", "party",
    [["4", "chaSkills", "competence"], ["1", "dc", "luck"]], [],
    "+4 competence to Charisma skills and +1 luck to save DCs."],
  ["Welcome to the Black Parade", "My Chemical Romance", "The Black Parade", "magic/unholy/silhouette-robe-evil-glow", "party",
    [[UP, "attack", "morale"]], [death(4)],
    `We'll carry on. ${UPTEXT} morale bonus to attack, and +4 on saves against fear and death effects.`],
  ["Believer", "Imagine Dragons", "Believer", "skills/melee/unarmed-punch-fist", "party",
    [[UP, "damage", "morale"], ["2", "fort", "morale"]], [],
    `${UPTEXT} morale bonus to damage and +2 morale to Fortitude saves.`],
  ["Seven Nation Army", "The White Stripes", "Seven Nation Army", "skills/melee/weapons-crossed-swords-white-blue", "party",
    [[UP, "attack", "competence"], ["4", "init", "competence"]], [],
    `${UPTEXT} competence bonus to attack and +4 competence to initiative.`],
  ["This Is War", "Thirty Seconds To Mars", "This Is War", "skills/melee/swords-triple-orange", "party",
    [[UP, "attack", "morale"], ["2", "ac", "dodge"]], [],
    `${UPTEXT} morale bonus to attack and +2 dodge to AC.`],
  ["Legends Never Die", "", "Legends Never Die", "magic/life/ankh-gold-blue", "party",
    [["@attributes.hd.total", "mhp", "untyped"], [UP, "allSavingThrows", "luck"]], [],
    `Gain extra hit points equal to your level, and ${UPTEXT} luck on all saves. The extra hit points leave when the song does.`],
  ["(Don't Fear) The Reaper", "Blue Öyster Cult", "Don't Fear the Reaper", "magic/death/undead-ghosts-trio-blue", "party",
    [[UP, "will", "morale"]], [death(4)],
    `${UPTEXT} morale bonus to Will saves, and +4 on saves against fear and death effects.`],
  ["I Won't Back Down", "Tom Petty", "I Won't Back Down", "magic/defensive/shield-barrier-blue", "party",
    [["4", "cmd", "morale"], [UP, "fort", "morale"]], [],
    `+4 morale to CMD and ${UPTEXT} morale bonus to Fortitude saves.`],
  ["My Demons", "STARSET", "My Demons", "creatures/unholy/demons-horned-glowing-pink", "turn",
    [["4", "str", "morale"], [UP1, "will", "morale"]], [],
    `Solo. +4 morale to Strength and ${UP1TEXT} morale bonus to Will saves.`],
  ["Drunken Sailor", "", "Drunken Sailor", "skills/social/diplomacy-unity-alliance", "party",
    [["4", "fort", "alchemical"], ["-2", "ref", "untyped"]], [],
    "+4 alchemical bonus to Fortitude saves, but -2 on Reflex saves."],
  ["Hero of Canton", "", "The Man They Call", "skills/melee/maneuver-greatsword-yellow", "turn",
    [["4", "chaSkills", "competence"], [UP1, "attack", "luck"]], [],
    `Solo. +4 competence to Charisma skills and ${UP1TEXT} luck bonus to attack.`],
  ["Brains!", "Aurelio Voltaire", "Brains!", "magic/control/hypnosis-mesmerism-eye", "party",
    [], [["allSavingThrows", "+[[4]] insight against mind-affecting effects"]],
    "Keep yours. +4 insight on saves against mind-affecting effects."],
  // The undead are immune to morale effects, so these use profane bonuses.
  ["Living Dead Girl", "Rob Zombie", "Living Dead Girl", "magic/control/fear-fright-monster-grin-purple-blue", "turn",
    [["4", "str", "profane"], ["4", "cha", "profane"], [UP1, "nac", "enh"], ["1", "dc", "profane"]], [],
    `Solo. +4 profane to Strength and Charisma, ${UP1TEXT} enhancement to natural armor, and +1 profane to save DCs.`],
  ["Spooky Scary Skeletons", "", "Spooky Scary Skeletons", "magic/death/hand-dirt-undead-zombie", "named:skelet",
    [["4", "str", "profane"], [UP1, "attack", "profane"], [UP1, "nac", "enh"], ["10", "landSpeed", "enh"], ["4", "skill.intimidate", "profane"]], [],
    `For friendly skeletons only. +4 profane to Strength and Intimidate, ${UP1TEXT} profane bonus to attack and enhancement to natural armor, and +10 ft. land speed.`],
  ["Spooky, Scary Skeletons - Undead Tombstone Remix", "", "Spooky Scary Skeletons (Remix)", "magic/death/hand-dirt-undead-zombie", "named:skelet",
    [["4", "str", "profane"], [UP1, "attack", "profane"], [UP1, "nac", "enh"], ["10", "landSpeed", "enh"], ["4", "skill.intimidate", "profane"]], [],
    `For friendly skeletons only. +4 profane to Strength and Intimidate, ${UP1TEXT} profane bonus to attack and enhancement to natural armor, and +10 ft. land speed.`]
];

/** Stable 8-character ids, as the system expects on changes. */
const changeId = i => `songbf${String(i).padStart(2, "0")}`;

export const PRESETS = rows.map(([title, artist, name, icon, who, changes, notes, text]) => ({
  key: `${title}|${artist}`, title, artist, scope: who.split(":")[0], names: who.split(":")[1] ?? "",
  item: {
    name, type: "buff", img: `icons/${icon}.webp`,
    system: {
      subType: "temp",
      description: { value: `<p>${text}</p>` },
      changes: changes.map(([formula, target, type], i) => ({ _id: changeId(i), formula, operator: "add", target, type, priority: 0 })),
      contextNotes: notes.map(([target, note]) => ({ target, text: note }))
    }
  }
}));

/** PF1 before v12 used short skill ids. */
const OLD_SKILLS = {
  stealth: "ste", bluff: "blf", intimidate: "int", "knowledge.religion": "kre",
  senseMotive: "sen", diplomacy: "dip", acrobatics: "acr"
};

/** Creation data for a starter buff, in the terms the installed PF1 version understands. */
export function presetItem(preset, systemVersion) {
  const item = structuredClone(preset.item);
  if (parseInt(systemVersion) < 12) {
    for (const change of item.system.changes) {
      if (change.target.startsWith("skill.")) change.target = `skill.${OLD_SKILLS[change.target.slice(6)]}`;
    }
  }
  return item;
}
