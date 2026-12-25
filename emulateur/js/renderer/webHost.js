// Browser host implementation of window.host for C64EMUL8R Web.

const SETTINGS_KEY = 'c64emul8r_web_settings';

async function fetchBytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return new Uint8Array(await res.arrayBuffer());
}

const api = {
  findRoms: async () => {
    const romFiles = {
      basic: 'roms/basic.bin',
      kernal: 'roms/kernal.bin',
      chargen: 'roms/chargen.bin',
      dos1541: 'roms/dos1541.bin',
    };
    const paths = {};
    const data = {};
    await Promise.all(
      Object.entries(romFiles).map(async ([k, url]) => {
        try {
          data[k] = await fetchBytes(url);
          paths[k] = url;
        } catch (err) {
          console.warn(`Could not load ROM ${k} from ${url}:`, err);
        }
      })
    );
    return { paths, data };
  },

  listPalettes: async () => [],

  openFile: (opts) =>
    new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      if (opts?.filters?.length) {
        const exts = opts.filters.flatMap((f) => f.extensions || []).map((e) => (e.startsWith('.') ? e : '.' + e));
        if (exts.length) input.accept = exts.join(',');
      }
      let settled = false;
      const done = (val) => {
        if (!settled) {
          settled = true;
          resolve(val);
        }
      };
      input.addEventListener('change', async () => {
        const file = input.files?.[0];
        if (!file) return done(null);
        const buf = new Uint8Array(await file.arrayBuffer());
        done({ path: file.name, name: file.name, data: buf });
      });
      input.addEventListener('cancel', () => done(null));
      window.addEventListener('focus', () => setTimeout(() => { if (!input.files?.length) done(null); }, 400), { once: true });
      input.click();
    }),

  readFile: async (path) => fetchBytes(path),
  readText: async (path) => {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
    return res.text();
  },

  saveFile: async (name, data) => {
    const blob = new Blob([data instanceof Uint8Array ? data : new Uint8Array(data)], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return name;
  },

  writeFile: async () => {},
  chooseDir: async () => null,
  listDir: async () => [],
  makeDir: async () => {},
  renamePath: async () => {},
  trashPath: async () => {},
  reveal: async () => {},
  openUrl: async (url) => { window.open(url, '_blank', 'noopener'); },
  runTool: async () => ({ code: 1, output: new Uint8Array(0), ms: 0 }),
  joinPath: async (...parts) => parts.filter(Boolean).join('/'),
  dirname: async (p) => p.split('/').slice(0, -1).join('/') || '.',
  homeDir: async () => '',
  userDataDir: async () => '',
  args: async () => ({}),

  loadSettings: async () => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },
  saveSettings: async (s) => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    } catch {}
  },

  toggleFullscreen: async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen().catch(() => {});
    }
  },
  setFullscreen: async (on) => {
    const was = !!document.fullscreenElement;
    if (on && !was) await document.documentElement.requestFullscreen().catch(() => {});
    if (!on && was) await document.exitFullscreen().catch(() => {});
    return was;
  },
  setTitle: async (t) => { document.title = t; },
  closeWindow: async () => {},
  pathForFile: (f) => f?.name ?? '',
  binmonListen: async () => 'Binary monitor TCP server is not available in the web build',
  binmonSend: async () => {},
  onBinmon: () => {},
  c64uRequest: async () => { throw new Error('C64 Ultimate network requests require the desktop build'); },
  c64uScan: async () => [],
  c64uFtpPut: async () => { throw new Error('C64 Ultimate FTP requires the desktop build'); },
  c64uFtpClean: async () => 0,
  onLaunchArgs: () => {},
  onClosing: () => {},
};

if (!window.host) {
  window.host = api;
}
