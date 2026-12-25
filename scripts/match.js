/** Reduce a title or artist to something comparable across releases of the same track. */
export function normalize(text) {
  return String(text ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Release details that don't make it a different song. Remixes, live cuts and covers are left alone. */
const NOISE = /\b(remaster(ed)?|from|theme|feat|ft|with|version|edit|mono|stereo|sing along)\b/i;
const DIFFERENT = /\b(remix|live|acoustic|instrumental|cover|karaoke|cappella)\b/i;

/** The names a Spotify title should answer to. */
export function titleForms(title) {
  const forms = new Set([normalize(title)]);
  const isNoise = part => NOISE.test(part.replace(/-/g, " ")) && !DIFFERENT.test(part);
  const clean = String(title ?? "")
    .replace(/\s+-\s+(.+)$/, (all, part) => isNoise(part) ? "" : all)
    .replace(/\s*[([]([^)\]]+)[)\]]/g, (all, part) => isNoise(part) ? "" : all);
  forms.add(normalize(clean));
  // Korean titles often carry the English one in brackets: 다시 만난 세계 (Into The New World)
  const bilingual = clean.match(/^([^(]*[^\u0000-\u024F\u2000-\u206F(][^(]*)\(([^)]+)\)\s*$/);
  if (bilingual) forms.add(normalize(bilingual[2]));
  forms.delete("");
  return forms;
}

/** Turn a Spotify currently-playing response into the few fields we use. */
export function readPlayback(data) {
  const item = data?.item;
  if (!item?.name) return null;
  return {
    id: item.id ?? item.uri ?? item.name,
    // Spotify may substitute a regional copy of a track; linked_from is the original.
    linkedId: item.linked_from?.id ?? null,
    title: item.name,
    artist: item.artists?.[0]?.name ?? "",
    artists: (item.artists ?? []).map(a => a.name),
    art: item.album?.images?.at(-1)?.url ?? null,
    playing: data.is_playing === true,
    progress: data.progress_ms ?? 0
  };
}

/** Exact track first, then same title by any credited artist (e.g. single vs. soundtrack copy). */
export function findSong(songs, track) {
  const titles = titleForms(track.title);
  const artists = (track.artists ?? [track.artist]).map(normalize);
  const byTitle = songs.filter(s => titles.has(normalize(s.title)));
  return songs.find(s => s.trackId && (s.trackId === track.id || s.trackId === track.linkedId))
    ?? byTitle.find(s => normalize(s.artist) && artists.includes(normalize(s.artist)))
    ?? byTitle.find(s => !normalize(s.artist))
    ?? null;
}
