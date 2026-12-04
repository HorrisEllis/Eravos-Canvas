/* ERAVOS desktop — updater.js (3.99, rebuilt 3.111). Asked: "an update service to check GitHub for updates with a toast asking to
 * update it" · then "It needs to run in the background? Like maybe an update tool. It closes the canvas and then doesn't apply the update".
 * What went wrong before (3.99): it closed ERAVOS first and then did everything in a hidden script that only waited for the main process
 * — Electron's helper processes keep the files locked a moment longer, the script stopped half way, nothing restarted, nothing was logged.
 * Now, in the background while you keep working:
 *   check     at start (after 15 s) and every 6 hours: GitHub's latest release, newer than this app → 'available' (the page asks)
 *   download  Update → the release's ERAVOS_<v>.zip streams to .appdata/update/ ('downloading', with how far)
 *   unpack    a hidden PowerShell Expand-Archive, ERAVOS still running → 'ready' (the page: Restart now · When I close ERAVOS)
 *   apply     ERAVOS Update (desktop/apply-update.ps1), its own process: waits for EVERY ERAVOS process from this folder to close,
 *             backs up the app, copies the new files (retrying locked ones), restores the backup on any failure, logs, restarts ERAVOS
 *   report    at the next start: update-result.json → 'applied' or 'failed' (with the log)
 * Installed by ERAVOS-Setup (Program Files): the update is the new Setup, downloaded in the background, run silently by ERAVOS Update
 * (Windows asks for admin once). Never in the project folder itself (a git checkout updates with git).
 *   create({ app, net, shell, appDir, workDir, send }) → { start, check(manual), download(), apply(), onQuit(), status } */
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const REPO = 'HorrisEllis/Eravos-Canvas', API = `https://api.github.com/repos/${REPO}/releases/latest`, LIST = `https://api.github.com/repos/${REPO}/releases?per_page=30`;
// 3.148 channels (his: "Can you integrate git into Eravos?"): stable = the releases; beta = also every merge to main (built and tested
// by the release workflow, published as a pre-release v<next>-beta.<run>). Kept in the update folder (channel.json).
const CHANNELS = ['stable', 'beta'];
const EVERY = 6 * 60 * 60 * 1000, FIRST = 15 * 1000, UA = { 'User-Agent': 'ERAVOS-updater' };

// '1.2.10' > '1.2.9'; a 'v' in front is ignored. 3.148 betas: '0.2.16-beta.4' is after 0.2.15 and '0.2.16-beta.3', before 0.2.16
function newer(a, b) {
  const p = (v) => { const [n, pre] = String(v || '').replace(/^v/i, '').split('-'); return { n: n.split('.').map(x => parseInt(x, 10) || 0), pre: pre === undefined ? null : (parseInt(String(pre).replace(/^\D+/, ''), 10) || 0) }; };
  const x = p(a), y = p(b); for (let i = 0; i < Math.max(x.n.length, y.n.length); i++) { if ((x.n[i] || 0) !== (y.n[i] || 0)) return (x.n[i] || 0) > (y.n[i] || 0); }
  if (x.pre === null || y.pre === null) return x.pre === null && y.pre !== null;   // the release itself is after any of its betas
  return x.pre > y.pre;
}
// the unpacked release: its ERAVOS.exe is at the top, or one folder down (the build zips an ERAVOS\ folder)
function stagedRoot(dir) {
  if (fs.existsSync(path.join(dir, 'ERAVOS.exe'))) return dir;
  for (const n of fs.existsSync(dir) ? fs.readdirSync(dir) : []) { const d = path.join(dir, n); if (fs.existsSync(path.join(d, 'ERAVOS.exe'))) return d; }
  return null;
}
const run = (cmd, args) => new Promise((res) => { const p = spawn(cmd, args, { windowsHide: true, stdio: 'ignore' }); p.on('exit', (c) => res(c)); p.on('error', () => res(-1)); });

function create(o) {
  const { app, net, shell, appDir, send } = o, work = o.workDir || path.join(appDir, '.appdata', 'update');
  const RESULT = path.join(work, 'update-result.json');
  let latest = null, timer = null, state = 'idle', staged = null, applyOnQuit = false, busy = null;
  const tell = (m) => { state = m.state || state; try { send(m); } catch (e) {} };
  const canApply = () => process.platform === 'win32' && fs.existsSync(path.join(appDir, 'ERAVOS.exe')) && !fs.existsSync(path.join(appDir, '.git'));
  // installed by ERAVOS-Setup (Program Files — "Uninstall ERAVOS.exe" beside ERAVOS.exe): the update is the new Setup, run silently;
  // a portable copy: the zip, unpacked and copied in. Either way ERAVOS Update needs admin where ERAVOS cannot write (Program Files).
  const viaSetup = () => fs.existsSync(path.join(appDir, 'Uninstall ERAVOS.exe'));
  const canWrite = () => { try { const t = path.join(appDir, '.update-test'); fs.writeFileSync(t, ''); fs.unlinkSync(t); return true; } catch (e) { return false; } };

  const CHAN = path.join(work, 'channel.json');
  const getChannel = () => { try { const c = JSON.parse(fs.readFileSync(CHAN, 'utf8')).channel; if (CHANNELS.includes(c)) return c; } catch (e) {} return /-beta/.test(app.getVersion()) ? 'beta' : 'stable'; };
  const setChannel = (c) => { if (!CHANNELS.includes(c)) return getChannel(); try { fs.mkdirSync(work, { recursive: true }); fs.writeFileSync(CHAN, JSON.stringify({ channel: c })); } catch (e) {} return c; };
  // beta: the newest of the recent releases and pre-releases that carries something to install; stable: GitHub's latest release
  async function fetchRelease() {
    const hd = { headers: Object.assign({ Accept: 'application/vnd.github+json' }, UA) };
    if (getChannel() !== 'beta') { const r = await net.fetch(API, hd); return r.ok ? { rel: await r.json() } : { status: r.status }; }
    const r = await net.fetch(LIST, hd); if (!r.ok) return { status: r.status };
    const all = (await r.json()).filter(x => !x.draft && (x.assets || []).some(a => /^ERAVOS(_|-Setup-)/i.test(a.name)));
    if (!all.length) return { status: 404 };
    return { rel: all.reduce((m, x) => (newer(String(x.tag_name).replace(/^v/i, ''), String(m.tag_name).replace(/^v/i, '')) ? x : m)) };
  }
  async function check(manual) {
    try {
      const f = await fetchRelease();
      if (!f.rel) { if (manual) tell({ state: 'error', message: f.status === 404 ? 'no release is published yet' : 'GitHub said ' + f.status }); return null; }
      const rel = f.rel, version = String(rel.tag_name || '').replace(/^v/i, '');
      const asset = (rel.assets || []).find(a => /^ERAVOS_.*\.zip$/i.test(a.name)), setup = (rel.assets || []).find(a => /^ERAVOS-Setup-.*\.exe$/i.test(a.name));
      latest = { version, channel: getChannel(), beta: !!rel.prerelease, current: app.getVersion(), name: rel.name || ('ERAVOS ' + version), notes: String(rel.body || '').slice(0, 1200), page: rel.html_url,
        zip: asset ? asset.browser_download_url : null, size: asset ? asset.size : 0, setup: setup ? setup.browser_download_url : null, setupSize: setup ? setup.size : 0 };
      latest.canInstall = canApply() && (viaSetup() ? !!latest.setup : !!latest.zip);
      if (newer(version, app.getVersion())) { if (state === 'ready' && staged) tell(Object.assign({ state: 'ready' }, latest)); else tell(Object.assign({ state: 'available', manual: !!manual }, latest)); return latest; }
      if (manual) tell({ state: 'current', version: app.getVersion() });
      return null;
    } catch (e) { if (manual) tell({ state: 'error', message: e.message }); return null; }
  }

  // download + unpack, in the background; ERAVOS keeps running
  function download() {
    if (busy) return busy;
    busy = (async () => {
      try {
        if (!latest) await check(true);
        if (!latest || !newer(latest.version, app.getVersion())) return false;
        if (!latest.canInstall) { shell.openExternal(latest.page); return false; }
        fs.mkdirSync(work, { recursive: true });
        const setup = viaSetup(), url = setup ? latest.setup : latest.zip, size = setup ? latest.setupSize : latest.size;
        const zip = path.join(work, setup ? `ERAVOS-Setup-${latest.version}.exe` : `ERAVOS_${latest.version}.zip`), part = zip + '.part', into = path.join(work, 'staged-' + latest.version);
        if (!fs.existsSync(zip)) {
          const r = await net.fetch(url, { headers: UA }); if (!r.ok || !r.body) throw new Error('download: GitHub said ' + r.status);
          const total = +r.headers.get('content-length') || size || 0, out = fs.createWriteStream(part), rd = r.body.getReader();
          let got = 0, lastTold = 0;
          for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; if (!out.write(Buffer.from(value))) await new Promise(res => out.once('drain', res));
            const now = Date.now(); if (now - lastTold > 400) { lastTold = now; tell({ state: 'downloading', version: latest.version, got, total }); } }
          await new Promise((res, rej) => out.end((e) => e ? rej(e) : res()));
          if (total && got !== total) throw new Error(`download stopped at ${got} of ${total} bytes`);
          fs.renameSync(part, zip);
        }
        if (setup) { staged = { setup: zip, version: latest.version }; tell(Object.assign({ state: 'ready' }, latest)); return true; }   // the Setup unpacks itself
        tell({ state: 'unpacking', version: latest.version });
        if (fs.existsSync(into)) fs.rmSync(into, { recursive: true, force: true });
        const lit = (s) => "'" + s.replace(/'/g, "''") + "'";
        const code = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', `Expand-Archive -LiteralPath ${lit(zip)} -DestinationPath ${lit(into)} -Force`]);
        const root = stagedRoot(into); if (code !== 0 || !root) throw new Error('the download could not be unpacked (it may be damaged) — try again');
        staged = { root, version: latest.version };
        tell(Object.assign({ state: 'ready' }, latest));
        return true;
      } catch (e) { tell({ state: 'error', message: e.message }); return false; } finally { busy = null; }
    })();
    return busy;
  }

  // ERAVOS Update, its own process; Windows asks for admin once where ERAVOS cannot write its own folder (Program Files)
  // 3.279 every launch attempt and how it ended, written by ERAVOS itself (ERAVOS can always write here; the helper may not have run at all)
  const LAUNCH_LOG = path.join(work, 'update-launch.log');
  const note = (m) => { try { fs.mkdirSync(work, { recursive: true }); fs.appendFileSync(LAUNCH_LOG, new Date().toISOString() + '  ' + m + '\r\n'); } catch (e) {} };
  function launch(st, from) {
    const script = path.join(__dirname, 'apply-update.ps1'); if (!fs.existsSync(script)) { tell({ state: 'error', message: 'ERAVOS Update (apply-update.ps1) is missing from this build' }); return null; }
    try { fs.rmSync(RESULT, { force: true }); } catch (e) {}
    // 3.123 the helper writes this file the moment it really runs; ERAVOS closes only then ("I hit restart and it closes eravos and does
    // nothing after": it closed 0.3 s after asking, before PowerShell — or the admin prompt — had got going, and nothing was left)
    const started = path.join(work, 'update-started.txt'), failed = path.join(work, 'update-launch-error.txt');
    try { fs.mkdirSync(work, { recursive: true }); fs.rmSync(started, { force: true }); fs.rmSync(failed, { force: true }); } catch (e) {}
    const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', script, '-Dest', appDir, '-Version', st.version, '-Work', work, '-Started', started].concat(st.setup ? ['-Setup', st.setup] : ['-Staged', st.root]);
    const q = (a) => String(a).replace(/'/g, "''"), opts = { detached: true, stdio: 'ignore', windowsHide: true };
    let p;
    // 3.141 ERAVOS Update.exe (his: "why not make it another exe?"): an ordinary program, started as you, its own window; it asks
    // Windows for admin itself (in front) for the Setup it runs. Arguments as it reads them: /KEY="value" (quoted here, not by Node).
    let exe = path.join(appDir, 'ERAVOS Update.exe');
    if (st.setup && fs.existsSync(exe)) {
      // 3.215 run a copy from the work folder: the one in the app folder stays free for the Setup to replace (his: "EBUSY … ERAVOS Update.exe")
      // 3.279 his 0.2.47 screenshot ("the updater wont run … nothing in the background"): the copy never said it ran, and nothing said why —
      // so a copy that does not start is followed by the one in the app folder, then by the Setup itself (apply)
      if (from !== 'app') { try { const copy = path.join(work, 'ERAVOS Update.exe'); fs.copyFileSync(exe, copy); exe = copy; } catch (e) { note('copy of ERAVOS Update.exe failed: ' + e.message); } }
      note('starting ' + exe);
      const a = [['SETUP', st.setup], ['DEST', appDir], ['VERSION', st.version], ['WORK', work], ['STARTED', started]].map(([k, v]) => `/${k}="${v}"`).join(' ') + (o.noStart ? ' /NOSTART' : '');   // noStart: the release check only
      try { p = spawn(exe, [a], { argv0: `"${exe}"`, detached: true, stdio: 'ignore', windowsVerbatimArguments: true, shell: false }); p.on('error', (e) => { try { fs.writeFileSync(failed, 'ERAVOS Update.exe: ' + e.message); } catch (er) {} });
        // it ended without saying it ran (Windows or a virus scanner stopped it): say so now, not after a minute
        p.on('exit', (c) => { if (!fs.existsSync(started) && !fs.existsSync(failed)) { try { fs.writeFileSync(failed, `ERAVOS Update.exe ended (code ${c}) before it began — it may have been blocked`); } catch (er) {} } });
        p.unref(); }
      catch (e) { try { fs.writeFileSync(failed, 'ERAVOS Update.exe: ' + e.message); } catch (er) {} }
      return { started, failed, exe: true };
    }
    try {
      // 3.141 the elevation step, as -EncodedCommand (base64 UTF-16LE): no quoting passes through Node and PowerShell twice (a path with a
      // space or an apostrophe could break the command, and the failure was silent). If Start-Process fails — the prompt declined, blocked —
      // its message goes to update-launch-error.txt and ERAVOS shows it at once instead of waiting.
      if (st.setup || !canWrite()) {
        const cmd = `try { Start-Process -FilePath 'powershell.exe' -Verb RunAs -WindowStyle Hidden -ErrorAction Stop -ArgumentList '${args.map(a => `"${q(a)}"`).join(' ')}' } ` +
          `catch { [IO.File]::WriteAllText('${q(failed)}', [string]$_.Exception.Message) }`;
        p = spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-EncodedCommand', Buffer.from(cmd, 'utf16le').toString('base64')], opts);
      }
      else p = spawn('powershell.exe', args, opts);
      p.on('error', (e) => tell({ state: 'error', message: 'ERAVOS Update could not start: ' + e.message })); p.unref();
    } catch (e) { tell({ state: 'error', message: 'ERAVOS Update could not start: ' + e.message }); return null; }
    return { started, failed };
  }
  // wait (up to `ms`) until the helper says it runs — or its launch says why it could not
  const waitStarted = (L, ms) => new Promise((res) => { const t0 = Date.now(); const tick = () => {
    if (fs.existsSync(L.started)) return res({ ok: true });
    if (fs.existsSync(L.failed)) { let m = ''; try { m = fs.readFileSync(L.failed, 'utf8').trim(); } catch (e) {} return res({ ok: false, why: m || 'it could not start' }); }
    if (Date.now() - t0 > ms) return res({ ok: false }); setTimeout(tick, 300); }; tick(); });
  // Restart now: hand over; close once ERAVOS Update is running (it starts ERAVOS again when it is done). If it never starts — the admin
  // prompt declined, PowerShell blocked — ERAVOS stays open and says so, with the update still ready.
  let waiting = null;   // the launch being waited for (Cancel / Run the installer myself end the wait)
  async function apply() {
    if (!staged) return false; const st = staged;
    const exeHere = !!st.setup && fs.existsSync(path.join(appDir, 'ERAVOS Update.exe'));
    tell({ state: 'starting', version: st.version, admin: !!(st.setup || !canWrite()), manual: !!st.setup });
    // 3.279 the exe writes its start file the moment it runs (before any prompt): a short wait each, the copy then the app folder's own
    let r = { ok: false }, whys = [];
    for (const from of exeHere ? ['copy', 'app'] : [null]) {
      const L = launch(st, from); if (!L) return false;
      const me = waiting = {}; r = await Promise.race([waitStarted(L, L.exe ? (o.exeWaitMs || 12000) : (o.startWaitMs || 60000)), new Promise(res => { me.stop = () => res({ ok: false, stopped: true }); })]);
      if (waiting === me) waiting = null;
      if (r.stopped) { note('cancelled'); return false; }
      note(r.ok ? 'it started' : 'it did not start' + (r.why ? ': ' + r.why : ' (no word from it)'));
      if (r.ok) break; if (r.why) whys.push(r.why);
    }
    // 3.279 neither started: open the downloaded Setup itself, the way a double-click does (Windows' own prompt, in front) — the update still goes in
    if (!r.ok && exeHere) { note('opening the Setup itself'); return manual(); }
    if (!r.ok) { tell({ state: 'error', message: 'ERAVOS Update did not start' + (r.why ? ': ' + r.why : (st.setup || !canWrite() ? ' — Windows asks for permission to update ERAVOS in Program Files; if the prompt was declined or did not show, use Run the installer myself' : '')) + '. ERAVOS stays open; the update is still ready.' }); tell(Object.assign({ state: 'ready' }, latest || { version: st.version })); return false; }
    staged = null; applyOnQuit = false;
    tell({ state: 'restarting', version: st.version });
    setTimeout(() => app.quit(), 300);
    return true;
  }
  // 3.141 Cancel: stop waiting; the update stays ready
  function cancel() { if (waiting && waiting.stop) waiting.stop(); waiting = null; if (staged) tell(Object.assign({ state: 'ready' }, latest || { version: staged.version })); return true; }
  // 3.141 Run the installer myself: the downloaded Setup opened the way a double-click opens it (Windows' own prompt, in front);
  // once it has started, ERAVOS closes so the installer can replace its files. A portable copy: its unpacked folder is shown.
  async function manual() {
    if (!staged) return false; const st = staged; if (waiting && waiting.stop) waiting.stop(); waiting = null;
    if (!st.setup) { shell.openPath(st.root); tell({ state: 'error', message: 'This copy of ERAVOS is not installed by Setup: close ERAVOS and copy the opened folder over it.' }); return false; }
    const err = await shell.openPath(st.setup);
    if (err) { tell({ state: 'error', message: 'The installer did not open: ' + err + '. It is in ' + st.setup }); tell(Object.assign({ state: 'ready' }, latest || { version: st.version })); return false; }
    staged = null; applyOnQuit = false; tell({ state: 'restarting', version: st.version, manual: true }); setTimeout(() => app.quit(), 1500); return true;
  }
  function later() { if (staged) { applyOnQuit = true; tell({ state: 'on-close', version: staged.version }); } return applyOnQuit; }
  // ERAVOS is closing with an update waiting to go in
  function onQuit() { if (applyOnQuit && staged) { const s = staged; applyOnQuit = false; staged = null; launch(s); } }

  // what the last update did (read once, at start)
  function report() {
    try { if (!fs.existsSync(RESULT)) return null; const r = JSON.parse(fs.readFileSync(RESULT, 'utf8').replace(/^﻿/, '')); fs.rmSync(RESULT, { force: true });
      // tidy: the zip and unpacked copy of a version now running are no longer needed
      if (r.ok) fs.readdirSync(work).filter(n => /^(ERAVOS_.*\.zip|ERAVOS-Setup-.*\.exe|staged-.*|backup)$/.test(n)).forEach(n => { try { fs.rmSync(path.join(work, n), { recursive: true, force: true }); } catch (e) {} });
      return Object.assign({ state: r.ok && app.getVersion() === r.version ? 'applied' : 'failed' }, r);
    } catch (e) { return null; }
  }
  function start() { const r = report(); if (r) setTimeout(() => tell(r), 2500); setTimeout(() => check(false), FIRST); timer = setInterval(() => check(false), EVERY); }
  function stop() { if (timer) clearInterval(timer); timer = null; }
  return { start, stop, check, download, apply, cancel, manual, later, onQuit, report, getChannel, setChannel, get status() { return { state, staged: staged && staged.version, latest, applyOnQuit, canApply: canApply(), channel: getChannel() }; }, get latest() { return latest; } };
}
module.exports = { create, newer, stagedRoot, REPO, CHANNELS };
