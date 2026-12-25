// Windows and little pictures for the EMUL8R BASIC editor's list of included files.
// What the files are and which lines name them is in core/ubasic/assets.ts.


import { ASSET_KINDS, assetThumb, badAssetName, guessWidth, whyNot } from '../../core/ubasic/assets.js';
import { btn, h } from './dom.js';
import { cssColour } from './spriteEditor.js';

/** a file picked or dropped (path '' when the system doesn't say where it is) */



export const kindLabel = (k) => ASSET_KINDS.find(([x]) => x === k)[1];
const GLYPHS= { sprites: '◆', charset: 'A', picture: '▣', map: '▦', music: '♪', sample: '∿', asm: 'asm', data: '01' };

const thumbs = new WeakMap