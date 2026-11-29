/* ERAVOS desktop — the canvas as an app (spec eravos.phase12-desktop).
 * One window, served from eravos://app/ (privileged secure scheme: stable origin, secure context, no port).
 * The app grants MIDI + microphone to its own origin only. The app folder (Program Files\ERAVOS when installed) has the
 * project's own layout — canvas/ tools/ schemas/ README.md, served as the app — and is never written to.
 * Your work lives in the library, Documents\ERAVOS: projects/ exports/ packs/ tools/ drop/ .appdata/ (see pickHome).
 * The tools are served from the library's tools/ (store S3, library-tools.js); the app folder's copy fills it on start. */
'use strict';
// 3.210 started by the Setup with --eravos-setup: the Setup's own window (desktop/setup-window.js), nothing of the canvas
if (process.argv.includes('--eravos-setup')) { require('./setup-window.js').run(); return; }
const { app, BrowserWindow, protocol, net, session, shell, ipcMain, Menu, dialog } = require('electron');
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');

const SCHEME = 'eravos', ORIGIN = 'eravos://app';
// the project tree: next to ERAVOS.exe (a build), or the repo root (electron desktop/ in dev)
const hasCanvas = (d) => fs.existsSync(path.join(d, 'canvas', 'index.html'));
const APP_DIR = [path.dirname(process.execPath), path.resolve(__dirname, '..', '..'), path.resolve(__dirname, '..')].find(hasCanvas) || path.resolve(__dirname, '..');
const SERVED = new Set(['canvas', 'tools', 'schemas', 'voice', 'README.md']);   // the only top-level names the app serves (voice/: her recordings — the web build serves it too)
protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true, codeCache: true } }]);

// ---------------------------------------------------------------- your library: Documents\ERAVOS
// Everything you make lives in ONE folder in Documents, never inside the app's own folder — so ERAVOS can be installed to
// Program Files, updated and uninstalled without touching your work:
//   Documents\ERAVOS\ projects\ (Save) · exports\ (bounces, renders) · packs\ (preset packs + .zip packs) · tools\ (extra tool
//   packs, .zip) · drop\ (anything → canvas) · .appdata\ (autosave, presets, window)
// ERAVOS_LIBRARY=<folder> moves it; a file named "portable" beside ERAVOS.exe keeps it all in the app's folder (a USB stick).
function writable(dir) { try { fs.mkdirSync(dir, { recursive: true }); const t = path.join(dir, '.write-test'); fs.writeFileSync(t, ''); fs.unlinkSync(t); return true; } catch (e) { return false; } }
function pickHome() {
  if (process.env.ERAVOS_LIBRARY) return path.resolve(process.env.ERAVOS_LIBRARY);
  if (fs.existsSync(path.join(APP_DIR, 'portable')) && writable(APP_DIR)) return APP_DIR;
  // 3.208 the folder chosen in the Setup (default Documents\ERAVOS, Browse… to change it) — used only if it can be written
  try { const c = require('./library-tools.js').chosen(path.join(app.getPath('appData'), 'ERAVOS', 'library.txt')); if (c && writable(c)) return path.resolve(c); } catch (e) {}
  return path.join(app.getPath('documents'), 'ERAVOS');
}
const HOME = pickHome();
const DIRS = { projects: path.join(HOME, 'projects'), exports: path.join(HOME, 'exports'), packs: path.join(HOME, 'packs'), tools: path.join(HOME, 'tools'), drop: path.join(HOME, 'drop'), appdata: path.join(HOME, '.appdata') };
// Earlier builds kept your folders beside ERAVOS.exe (the build folder, or %LOCALAPPDATA%\Programs\ERAVOS from the old installer),
// and before that in "ERAVOS Library". Move them into the library once — only into a folder that is still empty, never over your work.
function adopt(src, dst) {
  try {
    if (!fs.existsSync(src) || path.resolve(src) === path.resolve(dst) || !fs.readdirSync(src).some(n => !n.startsWith('.write-test'))) return;
    if (fs.existsSync(dst) && fs.readdirSync(dst).length) return;
    fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.rmSync(dst, { recursive: true, force: true });
    try { fs.renameSync(src, dst); } catch (e) { fs.cpSync(src, dst, { recursive: true }); fs.rmSync(src, { recursive: true, force: true }); }   // another drive
  } catch (e) { console.error('moving', src, '→', dst, e.message); }
}
const OLD_HOMES = [APP_DIR, process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs', 'ERAVOS')].filter(Boolean);
for (const old of OLD_HOMES) ['projects', 'exports', 'packs', 'drop', '.appdata'].forEach(n => adopt(path.join(old, n), DIRS[n === '.appdata' ? 'appdata' : n]));
// Its Mods/Packs are left behind: the tools now ship in tools/, and the old music packs would load them twice.
const OLD = [path.join(HOME, 'ERAVOS Library'), path.join(app.getPath('documents'), 'ERAVOS Library')].find(d => fs.existsSync(d));
if (OLD) [['Projects', 'projects'], ['Exports', 'exports'], ['Drop Here', 'drop'], ['.appdata', 'appdata']].forEach(([from, to]) => adopt(path.join(OLD, from), DIRS[to]));
Object.values(DIRS).forEach(d => fs.mkdirSync(d, { recursive: true }));
// store S3 (his words 2026-11-08: "no they were in program files. my eravos folder in documents is empty"): the tools live in the library.
// The app folder's tools/ is the first copy (the bundle) — put into Documents\ERAVOS\tools on start (only what changed; nothing you
// edited is overwritten) and served from there; the app folder answers only for a file the library does not have. In development (not
// packaged) the repo's tools/ is served as it is, so edits show at once — ERAVOS_LIBRARY_TOOLS=1 tries the library path there too.
// never let a missing helper stop ERAVOS from opening (0.2.19: a Setup without this file would not start) — without it the app serves
// the tools from its own folder, as before 3.155
let LIBTOOLS = null; try { LIBTOOLS = require('./library-tools.js'); } catch (e) { console.error('library-tools.js missing — tools served from the app folder:', e.message); }
const BUNDLE_TOOLS = path.join(APP_DIR, 'tools');
const TOOLS_IN_LIBRARY = !!LIBTOOLS && (app.isPackaged || process.env.ERAVOS_LIBRARY_TOOLS === '1');
if (TOOLS_IN_LIBRARY) { try { const r = LIBTOOLS.sync(BUNDLE_TOOLS, DIRS.tools, { version: app.getVersion() }); if (!r.skipped) console.log(`tools → ${DIRS.tools}: ${r.copied} copied, ${r.updated} updated, ${r.removed} removed, ${r.kept.length} of yours kept`); } catch (e) { console.error('tools into the library failed:', e.message); } }
app.setPath('userData', DIRS.appdata);
// 3.222 Settings › Performance › Graphics acceleration (his words, 2026-11-24: "maybe custom settings, like cpu cores, animations, graphics
// acceloratoin"): read before the app is ready (Chromium decides at start); a change waits for the next start (Restart ERAVOS now)
const GPU_PREFS = path.join(DIRS.appdata, 'graphics.json');
let gpuSaved = true; try { gpuSaved = JSON.parse(fs.readFileSync(GPU_PREFS, 'utf8')).accel !== false; } catch (e) {}
const GPU_AT_START = gpuSaved; if (!GPU_AT_START) app.disableHardwareAcceleration();
ipcMain.handle('eravos:gpu', (e, set) => {
  if (set && typeof set.accel === 'boolean') { gpuSaved = set.accel; try { fs.writeFileSync(GPU_PREFS, JSON.stringify({ accel: gpuSaved })); } catch (er) {} }
  let st = null; try { st = app.getGPUFeatureStatus(); } catch (er) {}
  return { accel: gpuSaved, pending: gpuSaved !== GPU_AT_START, status: st ? 'compositing ' + (st.gpu_compositing || '?') + ' · 2D canvas ' + (st['2d_canvas'] || '?') + ' · WebGL ' + (st.webgl || '?') : '' };
});
ipcMain.handle('eravos:relaunch', () => { app.relaunch(); app.exit(0); });

// ---------------------------------------------------------------- one instance
const PRIMARY = app.requestSingleInstanceLock();
if (!PRIMARY) app.quit();
let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

// ---------------------------------------------------------------- window state
const STATE = path.join(DIRS.appdata, 'window.json');
function loadState() { try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (e) { return { width: 1600, height: 1000, maximized: true }; } }
function saveState() { if (!win || win.isDestroyed()) return; try { const b = win.getNormalBounds(); fs.writeFileSync(STATE, JSON.stringify(Object.assign(b, { maximized: win.isMaximized() }))); } catch (e) {} }

// ---------------------------------------------------------------- import ledger (never take the same file twice; never move user files)
const LEDGER = path.join(DIRS.drop, '.imported.json');
let ledger = {}; try { ledger = JSON.parse(fs.readFileSync(LEDGER, 'utf8')); } catch (e) {}
const keyOf = (name, st) => `${name}|${st.size}|${Math.round(st.mtimeMs)}`;
function markImported(k) { ledger[k] = new Date().toISOString(); try { fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1)); } catch (e) {} }
const skip = (name) => name.startsWith('.') || /^READ ME/i.test(name) || /\.(tmp|part|crdownload|download)$/i.test(name);

let seq = 0; const pending = new Map();
function sendFile(file, source) {
  let st; try { st = fs.statSync(file); } catch (e) { return; }
  if (!st.isFile()) return;
  const name = path.basename(file), key = keyOf(name, st);
  if (source === 'drop' && ledger[key]) return;
  const id = ++seq; pending.set(id, { key, source, file });
  const data = fs.readFileSync(file);
  win.webContents.send('eravos:file', { id, name, source, data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) });
}
function whenStable(file, fn) { // wait until a file being copied in stops growing
  let last = -1, tries = 0;
  const check = () => { let s; try { s = fs.statSync(file).size; } catch (e) { return; } if (s === last && s > 0) return fn(); last = s; if (++tries < 60) setTimeout(check, 400); };
  setTimeout(check, 300);
}
let watching = false;
// Packs go over as ONE batch: the page orders them by their manifests' dependencies (core before tools) and installs
// them before the start screen appears; the drop folder follows once the page says the packs are done.
function sendPacks() {
  const list = [];
  // library packs/*.zip and tools/*.zip — extras on top of the app's own tools/ (packs dropped on the canvas are kept in packs/)
  for (const dir of [DIRS.packs, DIRS.tools]) for (const n of fs.readdirSync(dir).filter(n => /\.zip$/i.test(n) && !skip(n)).sort()) {
    try { const b = fs.readFileSync(path.join(dir, n)); list.push({ name: n, data: new Uint8Array(b.buffer, b.byteOffset, b.byteLength) }); } catch (e) { console.error('pack read failed', n, e.message); }
  }
  win.webContents.send('eravos:packs', list);
}
function startLibrary() {
  fs.readdirSync(DIRS.drop).filter(n => !skip(n)).sort().forEach(n => sendFile(path.join(DIRS.drop, n), 'drop'));
  if (watching) return; watching = true;
  const seen = new Map();
  try {
    fs.watch(DIRS.drop, (ev, name) => {
      if (!name || skip(name)) return; const file = path.join(DIRS.drop, name);
      if (seen.get(name)) return; seen.set(name, true);
      whenStable(file, () => { seen.delete(name); sendFile(file, 'drop'); });
    });
  } catch (e) { console.error('drop folder watch failed:', e.message); }
}

// ---------------------------------------------------------------- IPC
ipcMain.on('eravos:ready', () => sendPacks());
ipcMain.on('eravos:packs-done', () => startLibrary());
ipcMain.on('eravos:file-done', (e, r) => { const p = pending.get(r.id); if (!p) return; pending.delete(r.id); if (r.ok && p.source === 'drop') markImported(p.key); });
let UPDATER = null;
ipcMain.handle('eravos:update-check', () => UPDATER ? UPDATER.check(true) : null);
// 3.111 in the background: download + unpack while ERAVOS runs; then Restart now (apply) or When I close ERAVOS (later)
ipcMain.handle('eravos:update-download', () => UPDATER ? UPDATER.download() : false);
ipcMain.handle('eravos:update-apply', () => UPDATER ? UPDATER.apply() : false);
ipcMain.handle('eravos:update-cancel', () => UPDATER ? UPDATER.cancel() : false);
ipcMain.handle('eravos:update-manual', () => UPDATER ? UPDATER.manual() : false);
ipcMain.handle('eravos:update-later', () => UPDATER ? UPDATER.later() : false);
ipcMain.handle('eravos:update-status', () => UPDATER ? UPDATER.status : null);
ipcMain.handle('eravos:update-channel', (e, c) => UPDATER ? (c ? UPDATER.setChannel(c) : UPDATER.getChannel()) : 'stable');   // 3.148 stable · beta (every merge to main)
ipcMain.on('eravos:update-log', () => shell.openPath(path.join(DIRS.appdata, 'update', 'update.log')));
app.on('will-quit', () => { if (UPDATER) UPDATER.onQuit(); });
ipcMain.handle('eravos:info', () => ({ library: HOME, dirs: DIRS, version: app.getVersion(), desktop: true }));
// a dropped zip is kept in the library (Documents\ERAVOS), never in the app's folder: tools → tools\, every other pack → packs\
ipcMain.handle('eravos:keep-pack', (e, { name, data, kind }) => {
  const safe = path.basename(String(name || 'pack.zip')).replace(/[^\w.\- ]+/g, '_'); const dst = path.join(kind === 'tools' ? DIRS.tools : DIRS.packs, /\.zip$/i.test(safe) ? safe : safe + '.zip');
  try { if (fs.existsSync(dst) && fs.statSync(dst).size === data.byteLength) return { kept: false, path: dst }; fs.writeFileSync(dst, Buffer.from(data)); return { kept: true, path: dst }; } catch (err) { return { kept: false, error: err.message }; }
});
ipcMain.on('eravos:open-library', (e, sub) => shell.openPath(sub && DIRS[sub] ? DIRS[sub] : HOME));

// ---------------------------------------------------------------- ERAVOS Glass inside the app (host/glass.js, spec eravos.host)
// The event stream + command door run on loopback; the page reaches them as eravos://app/glass/* (same origin), and an
// outside caller (a script, the co-pilot) as http://127.0.0.1:4748/glass/. Its ledger and COS state live in .appdata.
let GLASS = null;
const GLASS_PORT = parseInt(process.env.ERAVOS_GLASS_PORT || '4748', 10);
async function startGlass() {
  const file = path.join(APP_DIR, 'host', 'glass.js'); if (!fs.existsSync(file) || process.env.ERAVOS_GLASS === '0') return;
  try { GLASS = await require(file).start({ root: APP_DIR, port: GLASS_PORT, data: path.join(DIRS.appdata, 'eravos') }); }
  catch (e) { GLASS = null; console.error('ERAVOS Glass did not start (the canvas runs without it):', e.message); }
}
ipcMain.on('eravos:glass', (e) => { e.returnValue = GLASS ? { events: '/glass/events', version: 1, port: GLASS.port } : null; });

// ---------------------------------------------------------------- app
const ALLOWED = new Set(['midi', 'midiSysex', 'media', 'fullscreen', 'clipboard-sanitized-write']);
// Node's URL doesn't know eravos: is a standard scheme (its .origin is "null") — compare scheme + host explicitly
const ours = (u) => { try { const x = new URL(String(u)); return x.protocol === SCHEME + ':' && x.host === 'app'; } catch (e) { return false; } };
function uniquePath(dir, name) { let p = path.join(dir, name); const ext = path.extname(name), base = path.basename(name, ext); for (let i = 2; fs.existsSync(p); i++) p = path.join(dir, `${base} (${i})${ext}`); return p; }

app.whenReady().then(async () => {
  if (!PRIMARY) return;
  await startGlass();
  protocol.handle(SCHEME, async (req) => {
    const u = new URL(req.url); if (u.host !== 'app') return new Response('not found', { status: 404 });
    if (u.pathname.startsWith('/glass/')) {   // the Glass door, same origin for the page
      if (!GLASS) return new Response('ERAVOS Glass is off', { status: 404 });
      const init = { method: req.method, headers: req.headers };
      if (req.method !== 'GET' && req.method !== 'HEAD') { init.body = await req.arrayBuffer(); }
      return net.fetch(`http://127.0.0.1:${GLASS.port}${u.pathname}${u.search}`, init);
    }
    let rel = decodeURIComponent(u.pathname); if (rel.endsWith('/')) rel += 'index.html';
    if (TOOLS_IN_LIBRARY && /^\/tools\//.test(rel)) {   // the tools: from Documents\ERAVOS\tools, else the app folder's copy
      const f = LIBTOOLS.resolve(rel.slice('/tools/'.length), DIRS.tools, BUNDLE_TOOLS);
      return f ? net.fetch(pathToFileURL(f).toString()) : new Response('not found', { status: 404 });
    }
    const file = path.resolve(APP_DIR, '.' + rel);
    if (!file.startsWith(APP_DIR + path.sep)) return new Response('forbidden', { status: 403 });
    // only the project's app folders — never your projects, .appdata or the Electron runtime next to them
    const parts = path.relative(APP_DIR, file).split(path.sep);
    if (!SERVED.has(parts[0]) || parts.some(p => p === 'node_modules' || p.startsWith('.'))) return new Response('not found', { status: 404 });
    try { if (!fs.statSync(file).isFile()) throw new Error(); } catch (e) { return new Response('not found', { status: 404 }); }
    return net.fetch(pathToFileURL(file).toString());
  });
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((wc, perm, cb, details) => {
    if (!ours(details.requestingUrl || wc.getURL()) || !ALLOWED.has(perm)) return cb(false);
    if (perm === 'media' && (details.mediaTypes || []).some(t => t !== 'audio')) return cb(false); // microphone only, never camera
    cb(true);
  });
  ses.setPermissionCheckHandler((wc, perm, origin) => ALLOWED.has(perm) && ours(origin));
  ses.on('will-download', (e, item) => {
    // every save lands in the library: preset packs → packs, projects (.erv, older .json) → projects, everything else (audio, video, images) → exports
    const name = item.getFilename(), dir = /\.(pack|pack\.schema)\.json$/i.test(name) ? DIRS.packs : /\.(erv|json)$/i.test(name) ? DIRS.projects : DIRS.exports, dst = uniquePath(dir, name);
    item.setSavePath(dst);
    item.once('done', (ev, state) => { if (win && !win.isDestroyed()) win.webContents.send('eravos:saved', { path: dst, folder: path.basename(dir), name: path.basename(dst), ok: state === 'completed' }); });
  });

  const st = loadState();
  win = new BrowserWindow({
    width: st.width || 1600, height: st.height || 1000, x: st.x, y: st.y, minWidth: 900, minHeight: 600,
    backgroundColor: '#07090d', title: 'ERAVOS', autoHideMenuBar: true, show: false,
    // 3.220 borderless (his words, 2026-11-24: "also borderless windows please?"): no Windows title bar — the toolbar is the window's top; the
    // minimise / maximise / close buttons stay, drawn by Windows in the toolbar's colours at its right end (eravos.css #topbar keeps them clear)
    ...(process.platform === 'win32' ? { titleBarStyle: 'hidden', titleBarOverlay: { color: '#0a0e14', symbolColor: '#d6e4f0', height: 52 } } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' },
  });
  if (st.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  ['resize', 'move', 'close'].forEach(ev => win.on(ev, saveState));
  const wc = win.webContents;
  // P11.3 (gate S): the page says "unsaved changes" → ask, instead of silently refusing to close
  wc.on('will-prevent-unload', (e) => {
    const c = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Close anyway', 'Stay'], defaultId: 1, cancelId: 1, title: 'ERAVOS',
      message: 'This song has changes that aren’t kept in a project or file yet.', detail: 'Autosave has the latest state and ERAVOS will offer it next time. To keep a copy: Session → Keep as project, or Save.' });
    if (c === 0) e.preventDefault();
  });
  wc.on('will-navigate', (e, url) => { if (!ours(url)) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  wc.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  wc.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (i.key === 'I' && i.control && i.shift) { wc.toggleDevTools(); e.preventDefault(); }
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'ERAVOS', submenu: [
      { label: 'Open the ERAVOS library (Documents)', click: () => shell.openPath(HOME) },
      { label: 'Open projects', click: () => shell.openPath(DIRS.projects) },
      { label: 'Open the drop folder', click: () => shell.openPath(DIRS.drop) },
      { type: 'separator' }, { role: 'reload' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'quit' } ] },
    { role: 'editMenu' },
  ]));
  win.loadURL(ORIGIN + '/canvas/index.html');   // the canvas; its tools load from /tools/ — the tools/ folder beside it
  // 3.99 updates: GitHub's latest release, at start and every 6 hours (a built app only — not `electron desktop/` from the repo)
  UPDATER = require('./updater').create({ app, net, shell, appDir: APP_DIR, workDir: path.join(DIRS.appdata, 'update'), send: (m) => { if (win && !win.isDestroyed()) win.webContents.send('eravos:update', m); } });
  if (app.isPackaged || fs.existsSync(path.join(APP_DIR, 'ERAVOS.exe'))) UPDATER.start();
  win.on('closed', () => { win = null; });
});
app.on('window-all-closed', () => { if (GLASS) GLASS.close(); app.quit(); });
