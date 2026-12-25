// User settings model, defaults and persistence.









export const JOY_DIRS= ['up', 'down', 'left', 'right', 'fire', 'fire2', 'button2'];

/** fire2: another key for the same fire button; button2: the C64GS second fire button (POTX) */




/** Input device ids: 'keysetA' | 'keysetB' | 'gamepad0'..'gamepad3' */




export const DEFAULT_SETTINGS= {
  machine: { video: 'PAL', sidModel: '6581', sid2Address: 0, sid2Model: '8580', reuSize: 0, turbo: 1, badlines: false, turboControl: 'manual', trueDrive: true, autoWarp: true, uci: true, ultimateAudio: false },
  romDir: '',
  video: { palette: 'Colodore', scale: 0, scanlines: 25, border: 'normal', smoothing: false, blend: 'none' },
  audio: { volume: 70, enabled: true, latencyMs: 60, sidQuality: 'resample' },
  input: {
    keyMode: 'symbolic',
    ports: { 1: ['gamepad1'], 2: ['keysetA', 'gamepad0'] },
    keysets: {
      A: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', fire: 'ControlRight', fire2: 'Numpad0', button2: 'NumpadDecimal' },
      B: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', fire: 'KeyF', fire2: 'KeyG', button2: 'KeyH' },
    },
    gamepad: { fire: [0, 2], up: [1], autofire: [3], button2: [4], deadzone: 0.35, keys: [{ button: 9, key: 'RUNSTOP' }, { button: 8, key: 'SPACE' }, { button: 5, key: 'F1' }] },
    autofireHz: 8,
    autofire: [],
  },
  ultimate: { browseDir: '', device: '', password: '', needPrompt: 'ask' },
  ub: { open: false, width: 520, text: '', path: '', saved: '', mc: true, scripts: [], start: 0, cur: 0, project: '', recent: [], addFiles: 'ask', todo: { items: [], groups: [] }, todoOpen: false, asmDrafts: [], tabs: [], tab: '', breaks: [] },
  tools: { java: '', kickass: '' },
  ui: { debugger: false, lastDir: '', recent: [], heatmap: false, spriteBounds: false, autoSymbols: false, symbolPath: '', panelSizes: '', notesWidth: 0, history: true, binaryMonitor: false, mcpLink: false, dbgBottom: 0, frameDir: '', frameSkipMoved: true, frameAutoCrop: false, frameIsolate: 1, engineNotice: '', joyKeys: true, debugStart: false, startAddr: '' },
};

// a copy of plain settings data (not structuredClone: macOS WebKit before Safari 15.4 lacks it and startup failed there)
const copy = (v)=> JSON.parse(JSON.stringify(v));

function merge(def, val){
  if (val === undefined || val === null) return copy(def);
  if (Array.isArray(def) || typeof def !== 'object' || def === null) return (typeof val === typeof def ? val : copy(def)) ;
  const out= {};
  for (const k of Object.keys(def )) out[k] = merge((def )[k], val[k]);
  return out;
}

export async function loadSettings(){
  const raw = await window.host.loadSettings();
  return merge(DEFAULT_SETTINGS, raw ?? {});
}

let saveTimer;
export function saveSettings(s){
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => window.host.saveSettings(s), 300);
}

/** Save now, without the delay (before the window closes). */
export async function flushSettings(s){
  clearTimeout(saveTimer);
  await window.host.saveSettings(s);
}

export const SID2_ADDRESSES = [0, 0xd420, 0xd440, 0xd500, 0xd600, 0xde00, 0xdf00];
export const REU_SIZES = [0, 128, 256, 512, 1024, 2048, 4096, 8192, 16384];
export const TURBO_SPEEDS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 77];

export function keyLabel(code){
  if (!code) return '—';
  const arrows= { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  if (arrows[code]) return arrows[code];
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ')
    .replace('ControlRight', 'R-Ctrl').replace('ControlLeft', 'L-Ctrl')
    .replace('ShiftLeft', 'L-Shift').replace('ShiftRight', 'R-Shift').replace('AltLeft', 'L-Alt').replace('AltRight', 'R-Alt');
}
