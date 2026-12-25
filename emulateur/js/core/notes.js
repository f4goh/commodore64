// Address notes for the debugger: plain text the user writes while working out
// a program, one note per line. Lines that start with an address annotate it:
//   $0340 | possible lives counter
//   $0340 .lives possible lives counter        (".name" also makes it a label)
//   $C000-$C0FF [sprite] player frames          ([tag] marks the range as data)
//   0810: main loop
// Data tags: [data] / [bytes], [words], [text], [sprite], [code] (code again).
// Other lines are free text and are kept as they are.

/** longest address range one note line may cover */
const MAX_RANGE = 0x4000;




/**
 * The user's notes by address: `at` holds notes written for exactly that address
 * (a range counts at its first address), `within` every address a range covers.
 * Several notes on one address are joined with " / ". `labels` come from ".name"
 * after the address, `regions` from [tags] (later lines win where they overlap).
 */


const TAGS= { data: 'bytes', bytes: 'bytes', byte: 'bytes', words: 'words', word: 'words', text: 'text', sprite: 'sprite', sprites: 'sprite', code: 'code' };

const add = (m, a, t) => { const p = m.get(a); m.set(a, p ? `${p} / ${t}` : t); };

export const emptyNotes = ()=> ({ at: new Map(), within: new Map(), labels: new Map(), regions: [] });

export function parseNotes(text){
  const notes = emptyNotes();
  for (const line of text.split(/\r?\n/)) {
    // "$hhhh" (1-4 digits) or a bare 4-digit address followed by | or :, an optional
    // "-$hhhh" / "-hhhh" end, then an optional separator before the note
    const m = line.match(/^\s*(?:\$([0-9a-f]{1,4})(?:\s*-\s*\$([0-9a-f]{1,4})|-([0-9a-f]{1,4})\b)?|([0-9a-f]{4})(?=\s*[|:]))\s*[|:;=-]?\s*(.*?)\s*$/i);
    if (!m || !m[5]) continue;
    const start = parseInt(m[1] ?? m[4], 16);
    const endHex = m[2] ?? m[3];
    let end = endHex ? parseInt(endHex, 16) : start;
    if (end < start || end - start >= MAX_RANGE) end = start;
    let rest = m[5];
    // ".name" label and "[tag]" data marking, in either order, before the note text
    for (let more = true; more;) {
      more = false;
      const lab = rest.match(/^\.([A-Za-z_][\w]*)\s*(.*)$/);
      if (lab) { notes.labels.set(start, lab[1]); rest = lab[2]; more = true; }
      const tag = rest.match(/^\[(\w+)\]\s*(.*)$/);
      if (tag && TAGS[tag[1].toLowerCase()]) { notes.regions.push({ start, end, kind: TAGS[tag[1].toLowerCase()] }); rest = tag[2]; more = true; }
    }
    if (!rest) continue;
    add(notes.at, start, rest);
    for (let a = start; a <= end; a++) add(notes.within, a, rest);
  }
  return notes;
}

/** the data region covering `addr` (the last matching line wins), undefined = code */
export function regionAt(notes, addr){
  if (!notes) return undefined;
  for (let i = notes.regions.length - 1; i >= 0; i--) {
    const r = notes.regions[i];
    if (addr >= r.start && addr <= r.end) return r.kind === 'code' ? undefined : r;
  }
  return undefined;
}

/**
 * Comment for one disassembled instruction: the note on its own address (a range's
 * note only on its first instruction, not repeated down a routine) and the note on
 * the address it reads, writes or jumps to (any address in a range, for tables).
 */
export function lineNote(notes, addr, target){
  const own = notes.at.get(addr);
  const used = target !== undefined && target !== addr ? notes.within.get(target) : undefined;
  if (!used || used === own) return own;
  const ref = `$${target.toString(16).toUpperCase().padStart(target < 0x100 ? 2 : 4, '0')}: ${used}`;
  return own ? `${own} · ${ref}` : ref;
}

/** short stable hash of a program path, to keep notes of same-named files apart */
export function pathHash(path){
  let h = 0x811c9dc5;
  for (const ch of path.toLowerCase().replace(/\\/g, '/')) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** notes file name (no folder) for a program path; undefined = no program loaded */
export function notesFileName(path){
  if (!path) return 'untitled.txt';
  const base = (path.split(/[\\/]/).pop() ?? 'program').replace(/[^\w.-]+/g, '_').slice(0, 60);
  return `${base}-${pathHash(path)}.txt`;
}
