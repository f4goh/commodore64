// Assembler files in an EMUL8R BASIC program: include asm "player.asm".
//
// parseAsmFile reads a file (and the ones it includes) into statements; AsmFiles joins every file's
// labels and puts the code into the program. The syntax is what ACME, KickAssembler, 64tass, ca65 and
// DASM files have in common, without macros, loops and conditions (those say so, by name).
//
// Code before any "* =" goes in with the program, wherever there's room, as instructions with labels.
// Code after "* = $C000" is assembled at that address on its own and placed there like a tune is.
// Something that can only be worked out from final addresses (a - b, table / 64) uses the addresses
// of the build before, and the program is built again until they stay the same (see build in codegen.ts).
//
// Names don't care about capitals, as in the rest of the language. Pure TypeScript (no DOM).

import { opcodeFor } from '../disasm.js';



export class AsmFileError extends Error { constructor(message, at) { super(message); } }





const MODES= ['imp', 'acc', 'imm', 'zp', 'zpx', 'zpy', 'abs', 'abx', 'aby', 'ind', 'izx', 'izy', 'rel'];
const isOp = (n) => MODES.some((m) => opcodeFor(n, m) !== undefined);
const BRANCHES = new Set(['BCC', 'BCS', 'BEQ', 'BMI', 'BNE', 'BPL', 'BVC', 'BVS']);

// ------------------------------------------------------------- paths
/** A file named inside another: from that file's folder. */
export function pathFrom(parent, ref){
  ref = ref.replace(/\\/g, '/');
  if (/^([a-z]:)?\//i.test(ref)) return ref;
  const out= [];
  for (const p of [...parent.replace(/\\/g, '/').split('/').slice(0, -1), ...ref.split('/')]) {
    if (p === '.' || (p === '' && out.length)) continue;
    if (p === '..' && out.length && out[out.length - 1] !== '..' && !/^([a-z]:)?$/i.test(out[out.length - 1])) out.pop(); else out.push(p);
  }
  return out.join('/');
}
const SOURCE = /^\s*(?:[.!]include|#include|\.import\s+source|#import|[!.](?:source|src)|include)\s+"([^"]+)"/i;
const BINARY = /^(?:[^;"]*:)?\s*(?:[.!](?:incbin|binary|bin)|incbin|\.import\s+(?:binary|c64))\s+"([^"]+)"/i;
const decode = (d) => new TextDecoder().decode(d).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

/** The files an assembler file names, as the program would name them. */
export function asmRefs(path, data){
  return decode(data).split('\n').flatMap((l)=> {
    const s = SOURCE.exec(l), b = s ? null : BINARY.exec(l);
    return s ? [{ path: pathFrom(path, s[1]), asm: true }] : b ? [{ path: pathFrom(path, b[1]), asm: false }] : [];
  });
}

/** Every file a program needs: the ones its include lines name, and the ones its assembler files (when read) name. */
export function neededFiles(src, files){
  const out= [];
  const add = (x) => {
    const was = out.find((o) => o.path === x.path);
    if (was && (was.asm || !x.asm)) return;
    if (was) was.asm = true; else out.push(x);
    const d = x.asm ? files.get(x.path) : undefined;
    if (d) for (const r of asmRefs(x.path, d)) add({ ...r, by: x.path });
  };
  for (const m of src.matchAll(/^\s*include\s+([a-z]+)\s+"([^"]+)"/gim)) add({ path: m[2], asm: m[1].toLowerCase() === 'asm' });
  return out;
}

// ------------------------------------------------------------- text

function encode(ch, enc){
  const c = ch.charCodeAt(0), low = c >= 0x61 && c <= 0x7a, up = c >= 0x41 && c <= 0x5a;
  if (enc === 'ascii') return c & 0xff;
  if (enc === 'petscii') return low ? c - 0x20 : c >= 0x20 && c <= 0x5d ? c : ch === '£' ? 0x5c : 0x3f;
  if (enc === 'petscii_mixed') return low ? c - 0x20 : up ? c + 0x80 : c;
  if (low) return c - 0x60;
  if (up) return enc === 'screen' ? c - 0x40 : c;
  return c === 0x40 ? 0 : c >= 0x5b && c <= 0x5f ? c - 0x40 : c;
}

/** Split at commas that aren't inside brackets or quotes; at: where each part starts. */
function commas(t){
  const out= [];
  let depth = 0, q = '', from = 0;
  for (let i = 0; i <= t.length; i++) {
    const c = t[i];
    if (i === t.length || (c === ',' && !depth && !q)) { const raw = t.slice(from, i); out.push({ t: raw.trim(), at: from + raw.length - raw.trimStart().length }); from = i + 1; }
    else if (q) { if (c === q) q = ''; }
    else if (c === '"' || (c === "'" && t[i + 2] === "'")) q = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
  }
  return out.length === 1 && !out[0].t ? [] : out;
}

// ------------------------------------------------------------- reading a file
const DATA= { byte: 1, by: 1, byt: 1, db: 1, '8': 1, '08': 1, char: 1, text: 1, tx: 1, word: 2, wo: 2, dw: 2, '16': 2, addr: 2 };
const TEXTS= { scr: 'screen_mixed', screen: 'screen_mixed', pet: 'petscii_mixed', petscii: 'petscii_mixed', raw: 'ascii' };
const ENCODINGS= { petscii_upper: 'petscii', petscii_mixed: 'petscii_mixed', screencode_upper: 'screen', screencode_mixed: 'screen_mixed', ascii: 'ascii' };
const IGNORED = new Set(['cpu', 'to', 'sl', 'p02', 'processor', 'setcpu', 'zeropage_none']);
const MISSING= {
  macro: 'Macros', mac: 'Macros', endmacro: 'Macros', pseudocommand: 'Macros', function: 'Functions', if: 'Conditions (if)', ifdef: 'Conditions (if)', ifndef: 'Conditions (if)', else: 'Conditions (if)', endif: 'Conditions (if)', fi: 'Conditions (if)',
  for: 'Loops', do: 'Loops', while: 'Loops', rept: 'Loops', repeat: 'Loops', next: 'Loops', segment: 'Segments', segmentdef: 'Segments', namespace: 'Namespaces', proc: 'Blocks (proc)', block: 'Blocks', struct: 'Structs', enum: 'Enums', eval: 'Changing a value (.eval)', set: 'Changing a value (!set)',
};



/** once: files that say #importonce and have been read (shared by all of a program's assembler files). */
export function parseAsmFile(path, files, unit, once = new Set()){
  const stmts= [], warnings= [];
  const anon = new Map();
  let hereCount = 0;
  let zone = `z${unit}`, zones = 0, global = `u${unit}`, enc= 'petscii';
  const stack= [];

  const read = (file, by) => {
    if (once.has(file)) return;
    const top= by ?? { file, line: 1, col: 1 };
    const data = files.get(file);
    if (!data) throw new AsmFileError(`Can't find the file "${file}"`, top);
    if (stack.includes(file)) throw new AsmFileError(`"${file}" includes itself (${[...stack.slice(stack.indexOf(file)), file].join(' → ')})`, top);
    stack.push(file);
    const lines = decode(data).split('\n');
    const semis = lines.some((l) => /^\s*;/.test(l));
    let comment = false;
    lines.forEach((raw, i) => {
      // comments out, leaving the columns as they were
      let t = '', q = '';
      for (let p = 0; p < raw.length; p++) {
        const c = raw[p], two = raw.slice(p, p + 2);
        if (comment) { if (two === '*/') { comment = false; t += '  '; p++; } else t += ' '; continue; }
        if (q) { t += c; if (c === q) q = ''; continue; }
        if (c === "'" && raw[p + 2] === "'") { t += raw.slice(p, p + 3); p += 2; continue; }
        if (c === '"') q = c;
        else if (two === '/*') { comment = true; t += '  '; p++; continue; }
        else if (two === '//') break;
        else if (c === ';') {
          const rest = raw.slice(p + 1).trim(), m = /^([a-z]{3})(?:\s+[#$(%<>].*)?$/i.exec(rest);
          if (!semis && m && isOp(m[1])) warnings.push({ msg: `Everything after a ; is a comment here, so "${rest}" is left out. Put it on a line of its own`, at: { file, line: i + 1, col: p + 1 } });
          break;
        }
        t += c;
      }
      if (q) throw new AsmFileError('This text has no closing quote', { file, line: i + 1, col: raw.lastIndexOf('"') + 1 });
      // "lda #0 : sta $d020": several to a line
      let from = 0;
      const cut = /("[^"]*"|'.')|\s:(?=\s)/g;
      for (let m = cut.exec(t); ; m = cut.exec(t)) {
        if (m && m[1]) continue;
        line(t.slice(from, m ? m.index : undefined), { file, line: i + 1, col: from + 1 }, from === 0);
        if (!m) break;
        from = m.index + 2;
      }
    });
    if (comment) throw new AsmFileError('A /* comment isn\'t closed with */', { file, line: lines.length, col: 1 });
    stack.pop();
  };

  /** the scope and spelling of a name as written */
  const keyOf = (n) => (n[0] === '.' ? `${zone}${n}` : n[0] === '@' ? `${global}${n}` : n).toLowerCase();

  const line = (text, start, first) => {
    let t = text.trimEnd(), col = start.col;
    const skip = (n) => { t = t.slice(n); col += n; const s = t.length - t.trimStart().length; t = t.slice(s); col += s; };
    const margin = first && /^\S/.test(t);
    skip(0);
    const at = ()=> ({ file: start.file, line: start.line, col });
    const fail = (msg, off = 0)=> { throw new AsmFileError(msg, { ...at(), col: col + off }); };
    let here = '';
    /** the address of this statement, as a label of its own */
    const pc = ()=> { if (!here) { here = `#${unit}.${hereCount++}`; stmts.push({ at: at(), k: 'label', key: here, shown: '*' }); } return here; };

    // ---- expressions
    const expr = (src, off)=> {
      const s = src;
      let p = 0;
      const ws = () => { while (p < s.length && /\s/.test(s[p])) p++; };
      const bad = ()=> fail(`I can't read "${src.trim()}"`, off + Math.min(p, s.length));
      const take = (re) => { ws(); re.lastIndex = p; const m = re.exec(s); if (m) p = re.lastIndex; return m; };
      const num = (v)=> ({ k: 'num', v });
      const sym = (key, shown)=> ({ k: 'sym', key, shown, at: { ...at(), col: col + off + p - shown.length } });
      const prim = ()=> {
        let m;
        if ((m = take(/\$([0-9a-f]+)|0x([0-9a-f]+)/iy))) return num(parseInt(m[1] ?? m[2], 16));
        if ((m = take(/%([01]+)/y))) return num(parseInt(m[1], 2));
        if ((m = take(/\d+/y))) return num(Number(m[0]));
        if ((m = take(/'(.)'|"(.)"/y))) return num(encode(m[1] ?? m[2], enc));
        if ((m = take(/!([a-z_]\w*)?([+-]+)/iy))) return jump(`!${(m[1] ?? '').toLowerCase()}`, m[2], m[0]);
        if ((m = take(/([.@]?[a-z_]\w*\$?)(\s*\()?/iy))) {
          if (m[2]) fail(`Functions like ${m[1]}( ) aren't supported in assembler files yet`, off);
          return sym(keyOf(m[1]), m[1]);
        }
        if (take(/\*/y)) return sym(pc(), '*');
        if (take(/-/y)) return { k: 'un', op: '-', e: prim() };
        if (take(/\+/y)) return prim();
        if (take(/~/y)) return { k: 'un', op: '~', e: prim() };
        if ((m = take(/[([]/y))) { const e = whole(); if (!take(m[0] === '(' ? /\)/y : /\]/y)) bad(); return e; }
        return bad();
      };
      const LEVELS = [/\|/y, /\^/y, /&/y, /<<|>>/y, /[+-]/y, /[*/%]/y];
      const level = (n)=> {
        if (n === LEVELS.length) return prim();
        let a = level(n + 1);
        for (let m = take(LEVELS[n]); m; m = take(LEVELS[n])) a = { k: 'bin', op: m[0], a, b: level(n + 1) };
        return a;
      };
      const whole = ()=> { const m = take(/[<>](?![<>])/y); return m ? { k: 'un', op: m[0] , e: whole() } : level(0); };
      const only = /^\s*([+-]+)\s*$/.exec(s);
      if (only) return jump('', only[1], only[1]);
      const e = whole();
      ws();
      if (p < s.length) bad();
      return e;
    };
    /** a jump to a nameless (or !name) label: + the next one, - the one before */
    const jump = (name, dir, shown)=> {
      // ACME: "--" is a label of its own; KickAssembler: "!--" is two back
      const id = name || dir, n = (anon.get(id) ?? 0) + (dir[0] === '-' ? (name ? -dir.length : -1) : name ? dir.length - 1 : 0);
      return { k: 'sym', key: `${unit}${id}#${n}`, shown, at: at() };
    };
    const mark = (id, shown) => { const n = anon.get(id) ?? 0; anon.set(id, n + 1); stmts.push({ at: at(), k: 'label', key: `${unit}${id}#${n}`, shown }); };
    const label = (n) => { stmts.push({ at: at(), k: 'label', key: keyOf(n), shown: n }); if (/^[a-z_]/i.test(n)) global = `u${unit}:${n.toLowerCase()}`; };

    for (;;) {
      if (!t) return;
      let m;
      if (/^[{}]|\{\s*$/.test(t)) {
        const w = /^[.!#]?(\w+)/.exec(t)?.[1].toLowerCase() ?? '';
        fail(MISSING[w] ? `${MISSING[w]} aren't supported in assembler files yet` : 'Blocks in { } aren\'t supported in assembler files yet');
      }
      // where the code goes
      if ((m = /^(?:\*\s*=|\.pc\s*=|[.!]?org\b\s*=?)\s*/i.exec(t))) {
        const e = commas(t.slice(m[0].length).replace(/\s*"[^"]*"\s*$/, ''))[0];
        if (!e) fail('Say where: * = $C000');
        const h = pc();
        stmts.push({ at: at(), k: 'org', e: expr(e.t, m[0].length + e.at), here: h });
        return;
      }
      // labels, then whatever follows them
      if ((m = /^([+-]+)(?=\s|$)/.exec(t))) { mark(m[1], m[1]); skip(m[0].length); continue; }
      if ((m = /^!([a-z_]\w*)?:/i.exec(t))) { mark(`!${(m[1] ?? '').toLowerCase()}`, m[0]); skip(m[0].length); continue; }
      if ((m = /^([.@]?[a-z_]\w*)\s*:(?!=)/i.exec(t))) { label(m[1]); skip(m[0].length); continue; }
      // names for values
      if ((m = /^(?:\.(?:label|const|var)\s+|!addr(?:ess)?\s+)?([.@]?[a-z_]\w*)\s*(?::?=(?!=)|\s\.?equ\b)\s*/i.exec(t))) {
        if (isOp(m[1])) fail(`"${m[1]}" is an instruction, so it can't be a name`);
        const e = expr(t.slice(m[0].length), m[0].length);
        stmts.push({ at: at(), k: 'const', key: keyOf(m[1]), shown: m[1], e });
        return;
      }
      if ((m = /^([.!#]?)([a-z0-9_]+(?:\.[bw])?)(?=\s|$|")\s*/i.exec(t))) {
        const w = m[2].toLowerCase();
        if ((m[1] || /^(include|incbin|dc\.[bw]|ds|subroutine|processor)$/.test(w)) && directive(w, t.slice(m[0].length), m[0].length, m[1])) return;
      }
      // instructions
      if ((m = /^([a-z]{3})(\+[12]|\.(?:a|abs|absolute|z|zp|zeropage))?(?![\w.])\s*/i.exec(t)) && isOp(m[1])) {
        instruction(m[1].toUpperCase(), m[2]?.toLowerCase(), t.slice(m[0].length), m[0].length);
        return;
      }
      // a label at the edge without its colon
      if (margin && col === 1 && (m = /^([.@]?[a-z_]\w*)(?:\s+(.*))?$/i.exec(t))) {
        const next = /^[.!]?([a-z0-9]+)/i.exec(m[2] ?? '');
        if (m[2] ? next && (isOp(next[1]) || /^[.!]/.test(m[2])) : !/^[a-z]{3}$/i.test(m[1])) { label(m[1]); skip(m[1].length); continue; }
      }
      if (/^(\+\w|:\w|\w+\s*\()/.test(t)) fail(`Macros (${/\w+/.exec(t)[0]}) aren't supported in assembler files yet`);
      const w = /^\S+/.exec(t)[0];
      fail(/^[.!#]/.test(w) ? `I don't know "${w}"` : `"${w}" isn't a 6502 instruction. A label ends in a colon, like loop:`);
    }

    function directive(w, rest, off, dot){
      const args = () => commas(rest).map((a) => ({ ...a, at: a.at + off }));
      const e = (a) => (a && a.t ? expr(a.t, a.at) : undefined);
      const need = (a, what)=> a ?? fail(`${dot}${w} needs ${what}`);
      const name = (a) => /^"([^"]+)"$/.exec(a?.t ?? '')?.[1] ?? fail(`${dot}${w} needs a file name in quotes`);
      if (w === 'importonce') { once.add(start.file); return true; }
      if (IGNORED.has(w)) return true;
      if (w === 'zone' || w === 'zn' || w === 'subroutine') { zone = `z${unit}.${++zones}`; if (rest.includes('{')) fail('Blocks in { } aren\'t supported in assembler files yet'); return true; }
      if (w === 'encoding') { const n = /^"?(\w+)"?$/.exec(rest.trim())?.[1].toLowerCase() ?? ''; enc = ENCODINGS[n] ?? fail(`The encodings are ${Object.keys(ENCODINGS).join(', ')}`, off); return true; }
      if (/^(include|source|src)$/.test(w) || (w === 'import' && (dot === '#' || /^source\b/i.test(rest)))) {
        read(pathFrom(start.file, name(commas(rest.replace(/^source\s+/i, ''))[0])), at());
        return true;
      }
      if (/^(incbin|binary|bin)$/.test(w) || w === 'import') {
        const kind = w === 'import' ? /^(binary|c64)\s+/i.exec(rest) : null;
        if (w === 'import' && !kind) fail('.import takes source, binary or c64, then a file name');
        const a = commas(rest.slice(kind?.[0].length ?? 0)).map((x) => ({ ...x, at: x.at + off + (kind?.[0].length ?? 0) })), f = pathFrom(start.file, name(a[0]));
        let data = files.get(f) ?? fail(`Can't find the file "${f}"`, off);
        if (kind?.[1].toLowerCase() === 'c64') data = data.subarray(2);
        // ACME: size, then how many to skip; the others the other way round
        const [skip2, len] = dot === '!' ? [e(a[2]), e(a[1])] : [e(a[1]), e(a[2])];
        stmts.push({ at: at(), k: 'bin', data, skip: skip2, len });
        return true;
      }
      const size = w === 'dc.b' ? 1 : w === 'dc.w' ? 2 : DATA[w], code = TEXTS[w], zero = w === 'null' || w === 'asciiz';
      if (size || code || zero) {
        const was = enc;
        if (code) enc = code; else if (dot === '!' && (w === 'text' || w === 'tx')) enc = 'ascii';
        const items = args().map((a)=> {
          const s = /^"([^"]*)"$/.exec(a.t);
          if (s && size !== 2) return Array.from(s[1], (c) => encode(c, enc));
          return expr(a.t || ' ', a.at);
        });
        if (zero) items.push([0]);
        enc = was;
        if (!items.length) fail(`${dot}${w} needs something to store`);
        stmts.push({ at: at(), k: 'data', size: size === 2 ? 2 : 1, items });
        return true;
      }
      if (w === 'fill' || w === 'fi' || w === 'res' || w === 'ds') { const a = args(); stmts.push({ at: at(), k: 'fill', n: need(e(a[0]), 'how many bytes'), v: e(a[1]) }); return true; }
      if (w === 'align') { const a = args(), acme = dot === '!'; stmts.push({ at: at(), k: 'align', n: need(e(a[0]), 'a size, like .align $100'), eq: acme ? e(a[1]) : undefined, v: e(a[acme ? 2 : 1]), acme }); return true; }
      if (MISSING[w]) fail(`${MISSING[w]} aren't supported in assembler files yet`);
      return false;
    }

    function instruction(name, force, arg, off){
      const put = (shape, src, o = 0) => {
        const e = src === undefined ? undefined : expr(src, o);
        stmts.push({ at: at(), k: 'op', name, shape, e, text: t, ...(force ? { size: /1|z/.test(force) ? 1 : 2 } : {}) });
      };
      if (!arg) return put('none');
      if (/^a$/i.test(arg)) return put('a');
      if (arg[0] === '#') return put('#', arg.slice(1), off + 1);
      if (arg[0] === '(') {
        let d = 0, end = 0;
        for (; end < arg.length; end++) { if (arg[end] === '(') d++; else if (arg[end] === ')' && !--d) break; }
        const inner = arg.slice(1, end), after = arg.slice(end + 1);
        const ix = /\s*,\s*x\s*$/i.exec(inner);
        if (!after.trim() && ix) return put('(,x)', inner.slice(0, ix.index), off + 1);
        if (/^\s*,\s*y\s*$/i.test(after)) return put('(),y', inner, off + 1);
        if (!after.trim() && opcodeFor(name, 'ind') !== undefined) return put('()', inner, off + 1);
      }
      const ix = /\s*,\s*([xy])\s*$/i.exec(arg);
      return ix ? put(ix[1].toLowerCase() === 'x' ? ',x' : ',y', arg.slice(0, ix.index), off) : put('', arg, off);
    }
  };

  read(path, null);
  return { path, stmts, warnings };
}

// ------------------------------------------------------------- putting them in the program
/** What a name outside the files means: a label in the program, or nothing. */




/** an expression as a label plus a number, when it comes to that */


export class AsmFiles {
  defs = new Map();
  segments= [];
  /** labels whose address in the build before was used, and what it was taken as */
  used = new Map();
  /** where each line of code is */
  map= [];
  /** branches, checked once everything has an address */
  branches= [];
  /** addresses in the parts at fixed places, by label */
  fixed = new Map();

  constructor(units, host, /** every label's address in the build before */ before) { this.host = host; this.before = before;
    units.forEach((u, unit) => {
      let seg= { unit, path: u.path, org: null, stmts: [], at: { file: u.path, line: 1, col: 1 } };
      this.segments.push(seg);
      for (const s of u.stmts) {
        if (s.k === 'label' || s.k === 'const') {
          const was = this.defs.get(s.key);
          if (was) throw new AsmFileError(`"${s.shown}" is already in ${was.at.file === s.at.file ? '' : was.at.file + ', '}line ${was.at.line}${was.shown !== s.shown ? ` as "${was.shown}" (capitals make no difference)` : ''}`, s.at);
          this.defs.set(s.key, { kind: s.k, shown: s.shown, at: s.at, unit, ...(s.k === 'const' ? { e: s.e } : { seg }) });
        }
        if (s.k === 'org' && !this.isHere(s.e, s.here)) {
          // the address label was for the part before: this statement starts a new one
          seg = { unit, path: u.path, org: -1, stmts: [], at: s.at };
          this.segments.push(seg);
        }
        seg.stmts.push(s);
      }
    });
    for (const seg of this.segments) if (seg.org !== null) {
      const s = seg.stmts.shift() ;
      const f = this.flat(s.e);
      if (!f || f.base !== null) throw new AsmFileError('An address here must be a plain number, like * = $C000 (or * = * + 16 to leave a gap)', s.at);
      seg.org = f.off;
    }
  }

  isHere(e, here){ return e.k === 'sym' ? e.key === here : e.k === 'bin' ? this.isHere(e.a, here) || this.isHere(e.b, here) : e.k === 'un' && this.isHere(e.e, here); }

  /** The names BASIC and asm blocks can use: labels and values that aren't local. */
  names(){
    return [...this.defs].filter(([k]) => /^[a-z_]\w*$/.test(k)).map(([name, d]) => ({ name, def: d.kind, at: d.at }));
  }
  /** for the machine code view and the debugger */
  readable(){ return [...this.defs].filter(([k, d]) => d.kind === 'label' && !/^#|#\d+$/.test(k)).map(([k, d]) => ['f_' + k, d.shown]); }

  /** A file's name used outside the files. undefined: there's none. */
  operand(name, off = 0){
    const d = this.defs.get(name);
    if (!d) return undefined;
    const f = d.kind === 'const' ? this.flat(d.e) : { base: 'f_' + name, off: 0 };
    if (!f) return this.value(d.e) + off;
    if (f.base === null) return (f.off + off) & 0xffff;
    return this.inProgram(f.base) ? { l: f.base, off: f.off + off } : (this.addr(f.base) + f.off + off) & 0xffff;
  }

  // ---- working things out
  seen= [];
  resolve(e){
    const d = this.defs.get(e.key);
    if (d) return d;
    const v = this.host.consts.get(e.key);
    if (v !== undefined) return { v };
    const l = /^[a-z_]\w*\$?$/.test(e.key) ? this.host.outside(e.key) : undefined;
    if (l !== undefined && (!this.before || this.before.has(l))) return { base: l };
    throw new AsmFileError(/^\d+[!+-]/.test(e.key) ? `There's no label for "${e.shown}" to go to` : `There's nothing called "${e.shown}": no label, value or variable`, e.at);
  }
  flat(e){
    if (e.k === 'num') return { base: null, off: e.v };
    if (e.k === 'sym') {
      const d = this.resolve(e);
      if ('v' in d) return { base: null, off: d.v };
      if ('base' in d) { const at = this.host.placed(d.base); return at === undefined ? { base: d.base, off: 0 } : { base: null, off: at }; }
      if (d.kind === 'label') return { base: 'f_' + e.key, off: 0 };
      return this.inside(e, () => this.flat(d.e));
    }
    if (e.k === 'un') {
      const f = this.flat(e.e);
      return f && f.base === null ? { base: null, off: e.op === '-' ? -f.off : e.op === '~' ? ~f.off : e.op === '<' ? f.off & 0xff : (f.off >> 8) & 0xff } : null;
    }
    const a = this.flat(e.a), b = this.flat(e.b);
    if (!a || !b) return null;
    if (e.op === '+' && (a.base === null || b.base === null)) return { base: a.base ?? b.base, off: a.off + b.off };
    if (e.op === '-' && (b.base === null || a.base === b.base)) return { base: b.base === null ? a.base : null, off: a.off - b.off };
    return a.base === null && b.base === null ? { base: null, off: this.sum(e.op, a.off, b.off, e) } : null;
  }
  inside(e, f){
    if (this.seen.includes(e.key)) throw new AsmFileError(`"${e.shown}" is made from itself`, e.at);
    this.seen.push(e.key);
    try { return f(); } finally { this.seen.pop(); }
  }
  sum(op, a, b, e){
    if ((op === '/' || op === '%') && !b) { const at = this.whereIs(e); if (this.before || !at) throw new AsmFileError('This divides by 0', at ?? this.at); return 0; }
    switch (op) {
      case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return Math.trunc(a / b); case '%': return a % b;
      case '&': return a & b; case '|': return a | b; case '^': return a ^ b; case '<<': return a << b; default: return a >> b;
    }
  }
  whereIs(e){ return e.k === 'sym' ? e.at : e.k === 'bin' ? this.whereIs(e.a) ?? this.whereIs(e.b) : e.k === 'un' ? this.whereIs(e.e) : undefined; }
  /** the address a label had in the build before */
  addr(l){ const v = this.before?.get(l) ?? 0; this.used.set(l, v); return v; }
  /** a number, from the addresses of the build before where it has to be */
  value(e){
    const f = this.flat(e);
    if (f) return f.base === null ? f.off : this.addr(f.base) + f.off;
    if (e.k === 'un') { const v = this.value(e.e); return e.op === '-' ? -v : e.op === '~' ? ~v : e.op === '<' ? v & 0xff : (v >> 8) & 0xff; }
    if (e.k === 'bin') return this.sum(e.op, this.value(e.a), this.value(e.b), e);
    const d = this.resolve(e ) ;
    return this.inside(e , () => this.value(d.e));
  }

  /** is this label with the program (not in a part at a fixed place)? */
  inProgram(l){ return !l.startsWith('f_') || !this.defs.get(l.slice(2))?.seg || this.defs.get(l.slice(2)).seg.org === null; }

  // ---- code
  at;

  /** Put a part's code into m: the program itself, or an assembler of its own at the part's address. */
  emit(seg, m){
    /** can m reach this label itself? (else its address is a number, from the build before) */
    const mine = (l) => (seg.org === null ? this.inProgram(l) : l.startsWith('f_') && this.defs.get(l.slice(2))?.seg === seg);
    const ready = !!this.before;
    const fail = (msg, at)=> { throw new AsmFileError(msg, at); };
    /** wide: it's an address, whatever it comes to. sure: the number is final (or will be checked in the next build) */
    const operand = (e)=> {
      const part = e.k === 'un' && (e.op === '<' || e.op === '>') ? e.op : undefined;
      const f = this.flat(part ? (e ).e : e);
      if (f && f.base !== null && mine(f.base)) return { v: { l: f.base, off: f.off, ...(part ? { part: part === '<' ? 'lo' : 'hi' } : {}) }, wide: !part, sure: true };
      const plain = f?.base === null;
      return { v: this.value(e), wide: !plain && !part, sure: plain || ready };
    };
    /** a number the layout hangs on: how many bytes to leave */
    const count = (e, what, at)=> {
      const v = this.value(e);
      if (v < 0 || v > 0x10000) { if (!ready && !this.flat(e)) return 0; fail(`${what} is ${v}`, at); }
      return v;
    };
    const byte = (e, at)=> {
      const o = operand(e);
      if (typeof o.v !== 'number') { if (typeof o.v === 'object' && o.v.part) return o.v; fail('An address doesn\'t fit in a byte: use < for its low half or > for its high half', at); }
      const v = o.v ;
      if (o.sure && (v < -128 || v > 255)) fail(`${v} doesn't fit in a byte: use < for its low half or > for its high half`, at);
      return v & 0xff;
    };
    const word = (e, at)=> {
      const o = operand(e);
      if (typeof o.v === 'number') { if (o.sure && (o.v < -0x8000 || o.v > 0xffff)) fail(`${o.v} doesn't fit in two bytes`, at); return o.v & 0xffff; }
      return o.v;
    };
    let line = '';
    for (const s of seg.stmts) {
      this.at = s.at;
      if (s.k !== 'label' && s.k !== 'const') { const k = `${s.at.file}:${s.at.line}`; if (k !== line) { line = k; this.map.push({ file: s.at.file, line: s.at.line, addr: m.pc }); } }
      switch (s.k) {
        case 'const': this.value(s.e); break; // a mistake in it shows even when nothing uses it
        case 'label': m.label('f_' + s.key); if (seg.org !== null) this.fixed.set('f_' + s.key, m.pc); break;
        case 'org': {
          const f = this.flat(s.e), n = f && f.base === 'f_' + s.here ? f.off : this.value(s.e) - this.addr('f_' + s.here);
          if (n < 0 && (f || ready)) fail('This goes back over what\'s there already', s.at);
          if (n > 0) m.bytes(...new Array(Math.min(n, 0x10000)).fill(0));
          break;
        }
        case 'fill': { const v = s.v ? byte(s.v, s.at) : 0, n = count(s.n, 'The number of bytes', s.at); for (let i = 0; i < n; i++) m.byte(v); break; }
        case 'align': {
          const n = count(s.n, 'The size', s.at), v = s.v ? byte(s.v, s.at) : s.acme ? 0xea : 0, eq = s.eq ? count(s.eq, 'The value', s.at) : 0;
          if (s.acme ? (eq & ~n) !== 0 : !n) fail(s.acme ? 'No address can come to that' : 'The size can\'t be 0', s.at);
          // with the program the address isn't final until the build is: it's built again when the code moves
          while (s.acme ? (m.pc & n) !== eq : m.pc % n) m.byte(v);
          break;
        }
        case 'bin': {
          const skip = s.skip ? count(s.skip, 'The start', s.at) : 0, len = s.len ? count(s.len, 'The length', s.at) : s.data.length - skip;
          if (skip > s.data.length || len < 0 || skip + len > s.data.length) fail(`The file has ${s.data.length} bytes`, s.at);
          const b = s.data.subarray(skip, skip + len);
          for (let i = 0; i < b.length; i += 4096) m.bytes(...b.subarray(i, i + 4096));
          break;
        }
        case 'data':
          for (const x of s.items) {
            if (Array.isArray(x)) m.bytes(...x);
            else if (s.size === 2) m.word(word(x, s.at));
            else m.byte(byte(x, s.at));
          }
          break;
        case 'op': this.op(s, m, operand, byte, fail);
      }
    }
  }

  op(s, m, operand, byte, fail){
    const { name, shape, at } = s, has = (x) => opcodeFor(name, x) !== undefined;
    const no = ()=> fail(`${name} can't be used like this: ${s.text}`, at);
    if (shape === 'none' || shape === 'a') {
      const mode= has('acc') ? 'acc' : 'imp';
      if (!has(mode) || (shape === 'a' && mode === 'imp')) fail(shape === 'a' ? `${name} can't be used like this: ${s.text}` : `${name} needs something to work on`, at);
      m.op(name, mode);
      return;
    }
    if (shape === '#') { if (!has('imm')) no(); m.op(name, 'imm', byte(s.e, at)); return; }
    const o = operand(s.e);
    if (BRANCHES.has(name)) {
      if (shape !== '') no();
      if (typeof o.v !== 'object' || o.v.part) fail(`${name} needs a label nearby (it reaches 127 bytes); use JMP to go further`, at);
      const v = o.v ;
      this.branches.push({ m, from: m.pc, l: v.l, off: v.off ?? 0, at, shown: s.text });
      m.op(name, 'rel', v);
      return;
    }
    const n = typeof o.v === 'number' ? o.v : undefined;
    if (n !== undefined && o.sure && (n < 0 || n > 0xffff)) fail(`${n} isn't an address (0 to $FFFF)`, at);
    const v= n !== undefined ? n & 0xffff : o.v;
    const small = !o.wide && (n === undefined || n < 256);
    if (shape === '()') { m.op(name, 'ind', v); return; }
    if (shape === '(,x)' || shape === '(),y') {
      const mode= shape === '(,x)' ? 'izx' : 'izy';
      if (!has(mode)) no();
      if (!small) fail('The address in brackets must be in zero page: $FB to $FE are free to use', at);
      m.op(name, mode, v);
      return;
    }
    const [short, long]= shape === ',x' ? ['zpx', 'abx'] : shape === ',y' ? ['zpy', 'aby'] : ['zp', 'abs'];
    if (s.size === 1 && !small) fail('This isn\'t in zero page', at);
    const mode = s.size !== 2 && small && has(short) ? short : has(long) ? long : small && has(short) ? short : no();
    m.op(name, mode, v);
  }

  /** After the program has its addresses: branches that don't reach. */
  checkBranches(){
    for (const b of this.branches) {
      const to = b.m.labels.get(b.l);
      if (to === undefined) continue;
      const d = to + b.off - (b.from + 2);
      if (d < -128 || d > 127) throw new AsmFileError(`"${b.shown}" is too far from its label (${Math.abs(d)} bytes; up to 127). Branch the other way round a JMP`, b.at);
    }
  }
}
