# Song Buffs (Spotify) for Foundry VTT

While a song plays on a chosen Spotify account, its buff is on the player characters. When the song changes, stops or is paused, the buff comes off. Needs Foundry 13 or later.

## Install

**With a link** (only works while this repository is public and has a release): in Foundry's setup screen, choose **Install Module** and paste

`https://github.com/The-Jynxed/foundry-song-buffs/releases/latest/download/module.json`

**By hand:** put this folder at `<Foundry user data>/Data/modules/song-buffs`, so `module.json` is directly inside it, and restart Foundry.

Then enable **Song Buffs (Spotify)** in the world.

## Connect Spotify (once per GM browser)

1. In the [Spotify developer dashboard](https://developer.spotify.com/dashboard), create an app with **Web API** ticked and the redirect URI `http://127.0.0.1:8888/callback`. Spotify requires the app's owner to have Premium.
2. In Foundry, go to **Game Settings > Song Buffs > Open Song Buffs**, paste the Client ID, and sign in with the account that hosts the Jam.
3. Spotify sends you to a page that won't load. Copy its full address back into the window and choose **Connect**.

If the hosting account isn't the one that owns the app, add it under the app's User Management first. The sign-in only allows reading the current song, and is stored in that browser, not in the world where players could read it.

## Pathfinder 1e starter songs

**Add starter songs** in the Song Buffs window makes 60 songs with ready-made buffs, in an item folder called Song Buffs. Edit any of them like a normal buff. Pressing it again only adds what's missing and keeps your edits.

- Most bonuses follow Inspire Courage: +1, then +2 at level 5, +3 at 11 and +4 at 17.
- Songs marked Solo buff whoever's turn it is, a step stronger.
- Usual stacking applies, so a morale song won't stack with Heroism, or a competence song with a bard's Inspire Courage.
- Extra damage dice and bonuses that only apply sometimes, such as "against fear", show as notes on the roll. Add them by hand.

## Set up your own songs

1. Make an Item for each buff. For most systems (D&D 5e included), add Active Effects to it. In Pathfinder 2e or Starfinder 2e, use an item of type Effect. In Pathfinder 1e, use a Buff item.
2. Play a song on Spotify and choose **Add playing song**, or **Add by title**.
3. Drag the Item onto the song's row.
4. Choose who gets it: **Whole party**, **Whoever's turn it is** when the song starts, or **Only certain names**. That last one buffs players' characters and friendly tokens in the active scene whose name contains what you type, such as `skeleton`.

The play button on a row applies that buff without Spotify. It stays until Spotify's song changes or you clear it, so it also works as a backup.

## Main characters

By default a song buffs every character a player owns, including familiars, summons and storage. To limit it, choose **Main characters** in the Song Buffs window, tick the player characters and save. Songs marked for whoever's turn it is then only work on those characters too.

## Good to know

- The GM must have the world open in the connected browser. Songs are checked every 3 seconds.
- Players should *play* the song in the Jam. Adding it to the queue only triggers the buff when it comes up.
- Pausing and resuming keeps the same character buffed. Starting the same song over counts as a new turn's song.
- **Whoever's turn it is** does nothing on an enemy's turn or outside combat.
- Songs also match by title and any credited artist. Remastered, soundtrack and featured-artist labels are ignored; remixes, live cuts and instrumentals don't count.

## Tests

`npm test`
