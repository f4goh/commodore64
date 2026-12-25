// RAM value search ("cheat finder") and watch values, byte or 16-bit word
// (low byte first, as the 6502 stores them). Pure functions, no DOM.





/** tests that compare with the previous snapshot (the others need none) */
export const NEEDS_BASELINE= new Set(['decreased1', 'increased1', 'decreasedBy', 'increasedBy', 'decreased', 'increased', 'changed', 'same']);
/** tests that take a number */
export const NEEDS_VALUE= new Set(['equals', 'decreasedBy', 'increasedBy']);

export function readValue(mem, addr, size){
  return size === 1 ? mem[addr & 0xffff] : mem[addr & 0xffff] | (mem[(addr + 1) & 0xffff] << 8);
}

/** every address a value of this size can start at */
export function allAddresses(size){
  return Array.from({ length: size === 1 ? 0x10000 : 0xffff }, (_, a) => a);
}

/**
 * Candidates that pass the test, comparing `now` with the `before` snapshot.
 * Differences wrap like the CPU's arithmetic, so a byte counter going $00 -> $FF
 * decreased by one; "decreased"/"increased" (any amount) take the shorter way round.
 */
export function filterCandidates(now, before, candidates,
    test, size, value = 0){
  const mask = size === 1 ? 0xff : 0xffff, half = (mask + 1) >> 1;
  return candidates.filter((a) => {
    const v = readValue(now, a, size);
    if (test === 'equals') return v === (value & mask);
    const diff = (v - readValue(before, a, size)) & mask; // how far it went up, modulo the size
    switch (test) {
      case 'decreased1': return diff === mask;
      case 'increased1': return diff === 1;
      case 'decreasedBy': return value > 0 && diff === ((mask + 1 - (value & mask)) & mask);
      case 'increasedBy': return value > 0 && diff === (value & mask);
      case 'decreased': return diff >= half;
      case 'increased': return diff > 0 && diff < half;
      case 'changed': return diff !== 0;
      default: return diff === 0;
    }
  });
}
