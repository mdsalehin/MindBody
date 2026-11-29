// Plays the Pulse Studio demo in a visible Chrome window, with Bangla captions.
//
//   npm run demo                  every chapter, at a slow pace
//   npm run demo -- --fast        quicker pace
//   npm run demo -- --flow        the whole business in order, from a new studio's email onwards
//   npm run demo -- --phone       on a phone-sized screen
//   npm run demo -- --only staff  one chapter, or several: --only noshow,schedulecheck (see chapters.mjs for the names)
//   npm run demo -- --from cash   from that chapter to the end
//   npm run demo -- --list        list the chapters
//
// Needs web/.env (Blocks settings) and web/.env.demo with DEMO_PASSWORD=<the test users' password>.
// Starts the dev server if it is not running, and stops it again at the end.
// Each run of the "staff" chapter invites one real demo instructor (a yopmail address).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import https from "node:https";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chapters } from "./chapters.mjs";
import { tour, edge, more } from "./tour.mjs";

const WEB = fileURLToPath(new URL("../../", import.meta.url));
const readEnv = (file) => fs.existsSync(WEB + file)
  ? Object.fromEntries(fs.readFileSync(WEB + file, "utf8").split("\n").filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]))
  : {};
const env = { ...readEnv(".env"), ...readEnv(".env.demo") };
const args = process.argv.slice(2);

if (args.includes("--list")) {
  for (const c of chapters) console.log(`${c.name.padEnd(12)} ${c.title}`);
  process.exit(0);
}
if (!env.DEMO_PASSWORD) {
  console.error("web/.env.demo is missing DEMO_PASSWORD (the test users' password).");
  process.exit(1);
}

const host = env.VITE_BLOCKS_DEV_HOST || "dfeepq.slsblx.com";
const port = env.VITE_BLOCKS_DEV_PORT && env.VITE_BLOCKS_DEV_PORT !== "443" ? `:${env.VITE_BLOCKS_DEV_PORT}` : "";
const BASE = `https://${host}${port}`;
const SLOW = args.includes("--fast") ? 1 : Number(env.DEMO_SLOW || 1.8);
// --phone: a phone-sized screen (390 × 844), as the PRD asks for the end-to-end run before each pilot.
const PHONE = args.includes("--phone");
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : undefined;
const from = args.includes("--from") ? args[args.indexOf("--from") + 1] : undefined;
const start = from ? chapters.findIndex((c) => c.name === from) : 0;
// --flow: the whole business in order, from the Admin opening a new studio (the owner's email) to the end.
const FLOW = "admin,setup,login,forgot,owner,staff,frontdesk,instructor,members,names,import,passes,sell,methods,checkin,qr,freeze,payments,cash,paper,classes,schedulecheck,booking,classcheckin,noshow,studiopage,join,applogin,member,lastseat,road,messages,reports,todaynums,activity,extras,undo,deskwork,views,help,language,logoutall";
const order = only ?? (args.includes("--flow") ? FLOW : undefined);
// --tour: the business walkthrough (a brand-new studio, start to end); --edge: the edge cases;
// --more: every other feature, on the demo studio.
// --shots <folder>: save a screenshot at each meaningful step, plus manifest.json, for the walkthrough page.
const SHOTS = args.includes("--shots") ? path.resolve(args[args.indexOf("--shots") + 1]) : undefined;
const pool = [...chapters, ...tour, ...edge, ...more];
const picked = args.includes("--tour") ? tour : args.includes("--edge") ? edge : args.includes("--more") ? more
  : order ? order.split(",").map((n) => pool.find((c) => c.name === n)).filter(Boolean) : chapters.slice(Math.max(start, 0));
if ((only && picked.length === 0) || (from && start < 0)) { console.error(`No chapter "${only ?? from}". Try --list.`); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The local dev certificate is self-signed, so only this check skips certificate verification.
const isUp = () => new Promise((resolve) => {
  const request = https.get(`${BASE}/login`, { rejectUnauthorized: false, timeout: 3000 }, (response) => { response.resume(); resolve(response.statusCode === 200); });
  request.on("error", () => resolve(false));
  request.on("timeout", () => { request.destroy(); resolve(false); });
});

// ---- dev server ----
// Its output goes to a log file in the temp folder, so a crash can be read afterwards.
// If the app stops answering during a run (for example a dev server started elsewhere was
// closed), ensureServer() starts our own again and the chapter carries on.
let server;
const serverLog = path.join(process.env.TMPDIR || "/tmp/", "pulse-demo-vite.log");
async function ensureServer() {
  if (await isUp()) return true;
  console.log(server ? "  (the app stopped answering; starting it again)" : "Starting the app...");
  const out = fs.openSync(serverLog, "a");
  server = spawn("npx", ["vite"], { cwd: WEB, stdio: ["ignore", out, out], detached: true });
  for (let i = 0; i < 60 && !(await isUp()); i++) await sleep(1000);
  return isUp();
}
if (!(await ensureServer())) { console.error(`The app did not start at ${BASE}. See ${serverLog}`); process.exit(1); }

// ---- Chrome ----
const CHROME = env.DEMO_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const profile = fs.mkdtempSync((process.env.TMPDIR || "/tmp/") + "pulse-demo-");
const debugPort = 9300 + Math.floor(Math.random() * 500);
// A fake camera that "films" a picture file, so the QR chapter can scan a real member card.
// The chapter writes the card into this file before opening the scanner; a blank start image keeps Chrome happy.
const cameraFile = path.join(process.env.TMPDIR || "/tmp/", "pulse-demo-camera.y4m");
if (!fs.existsSync(cameraFile)) { try { const { writeCameraQr } = await import("./prepare.mjs"); await writeCameraQr("PULSE-DEMO", cameraFile); } catch {} }
const chrome = spawn(CHROME, [
  "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${cameraFile}`,
  "--no-first-run", "--no-default-browser-check", "--disable-search-engine-choice-screen", "--disable-gpu",
  "--ignore-certificate-errors", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`,
  PHONE ? "--window-size=430,960" : "--window-size=1440,920", "--window-position=30,30", "about:blank"
], { stdio: "ignore" });

let finished = false;
function finish(code) {
  if (finished) return;
  finished = true;
  try { chrome.kill(); } catch {}
  if (server) { try { process.kill(-server.pid); } catch {} }
  // Chrome may still be writing its profile while it shuts down; a leftover temp folder is harmless.
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 }); } catch {}
  process.exit(code);
}
process.on("SIGINT", () => finish(130));

let page; for (let i = 0; i < 120 && !page; i++) { await sleep(250); try { page = (await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json()).find((t) => t.type === "page"); } catch {} }
if (!page) { console.error("Chrome did not open."); finish(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const pageErrors = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result); pending.delete(d.id); }
  if (d.method === "Runtime.exceptionThrown") pageErrors.push((d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).slice(0, 160)); };
// Gives up after 30 s instead of waiting forever for a window that is gone.
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const i = ++id;
  const timer = setTimeout(() => { pending.delete(i); reject(new Error(`Chrome did not answer (${method})`)); }, 30000);
  pending.set(i, (value) => { clearTimeout(timer); resolve(value); });
  ws.send(JSON.stringify({ id: i, method, params }));
});
// Closing the Chrome window ends the demo cleanly.
ws.onclose = () => { console.log("\nThe Chrome window was closed. Demo stopped."); finish(0); };
chrome.on("exit", () => { console.log("\nChrome closed. Demo stopped."); finish(0); });
await send("Runtime.enable"); await send("Page.enable");
if (PHONE) { await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); }
// The app quietly runs the hourly job when Today opens; the demo turns that off so its chapters
// can press "Send reminders now" and show what it does.
await send("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("pulse:auto-run-off", "1"); } catch {}` });
// Downloads (the reports chapter's "Export all") go to a temp folder, without asking.
const downloads = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp/", "pulse-demo-downloads-"));
await send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloads }).catch(() => {});

// ---- helpers the chapters use ----
const ev = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true })).result?.value;
const waitFor = async (expr, ms = 20000) => { for (let t = 0; t < ms; t += 250) { if (await ev(expr)) return true; await sleep(250); } return false; };
const pause = (ms) => sleep(ms * SLOW);
let current = { n: "", text: "", sub: "" };
const drawCaption = () => ev(`(() => {
  let bar = document.getElementById("demo-caption");
  if (!bar) {
    bar = document.createElement("div"); bar.id = "demo-caption";
    bar.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:2147483647;max-width:860px;width:calc(100% - 48px);background:#0d7a62;color:#fff;border-radius:16px;padding:16px 22px;font:600 21px/1.45 'Hind Siliguri',system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.35);display:flex;gap:16px;align-items:flex-start;pointer-events:none";
    document.documentElement.appendChild(bar);
  }
  bar.innerHTML = '<span style="flex:none;background:#fff;color:#0d7a62;border-radius:999px;min-width:42px;height:42px;padding:0 8px;display:grid;place-items:center;font-size:18px">' + ${JSON.stringify(current.n)} + '</span><span>' + ${JSON.stringify(current.text)} + (${JSON.stringify(current.sub)} ? '<br><span style="font-weight:400;font-size:17px;opacity:.92">' + ${JSON.stringify(current.sub)} + '</span>' : '') + '</span>';
  return 1;
})()`);
let stepNo = 0;
const t = {
  downloads, cameraFile,
  BASE, PASSWORD: env.DEMO_PASSWORD, ev, waitFor, pause, sleep,
  /** Shows a caption; `same` keeps the step number. */
  async caption(text, sub = "", same = false) { if (!same) stepNo += 1; current = { n: String(stepNo), text, sub }; console.log(`  [${stepNo}] ${text}`); await drawCaption(); },
  async go(path, readyExpr) { await ensureServer(); await send("Page.navigate", { url: `${BASE}${path}` }); await waitFor(readyExpr ?? "document.readyState === 'complete'"); await sleep(800); await drawCaption(); },
  redraw: drawCaption,
  byText: (selector, text) => `[...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.textContent.trim().includes(${JSON.stringify(text)}))`,
  field: (label) => `[...document.querySelectorAll('label.form-field')].find(l => l.querySelector('span')?.textContent.trim() === ${JSON.stringify(label)})`,
  glow: (expr) => ev(`(() => { const el = ${expr}; if (!el) return 0; el.scrollIntoView({ block: "center", behavior: "smooth" }); const old = el.style.boxShadow; el.style.transition = "box-shadow .2s"; el.style.boxShadow = "0 0 0 4px #f4a46a, 0 0 24px 8px rgba(244,164,106,.85)"; setTimeout(() => (el.style.boxShadow = old), 1600); return 1; })()`),
  /**
   * Walkthrough screenshot (only with --shots): the page without the caption, its address, and where
   * the next click goes (as fractions of the screen), so the walkthrough page can mark it.
   */
  async shot(id, click) {
    if (!SHOTS || !id) return;
    let rect = null;
    if (click) {
      await ev(`(() => { const el = ${click}; if (el) el.scrollIntoView({ block: "center" }); return 1; })()`); await sleep(500);
      rect = JSON.parse((await ev(`(() => { const el = ${click}; if (!el) return "null"; const r = el.getBoundingClientRect(); return JSON.stringify({ x: r.x / innerWidth, y: r.y / innerHeight, w: r.width / innerWidth, h: r.height / innerHeight }); })()`)) ?? "null");
    }
    await ev(`(() => { const c = document.getElementById("demo-caption"); if (c) c.style.visibility = "hidden"; return 1; })()`);
    const image = await send("Page.captureScreenshot", { format: "jpeg", quality: 72 });
    await ev(`(() => { const c = document.getElementById("demo-caption"); if (c) c.style.visibility = ""; return 1; })()`);
    fs.mkdirSync(SHOTS, { recursive: true });
    fs.writeFileSync(path.join(SHOTS, `${id}.jpg`), Buffer.from(image.data, "base64"));
    const file = path.join(SHOTS, "manifest.json");
    const manifest = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { steps: [], facts: {} };
    manifest.steps = manifest.steps.filter((s) => s.id !== id);
    manifest.steps.push({ id, url: await ev("location.href"), rect });
    fs.writeFileSync(file, JSON.stringify(manifest, null, 1));
  },
  /** Facts the walkthrough page shows (the emails and names a tour run used). */
  fact(key, value) {
    if (!SHOTS) return;
    const file = path.join(SHOTS, "manifest.json");
    const manifest = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { steps: [], facts: {} };
    manifest.facts[key] = value;
    fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(file, JSON.stringify(manifest, null, 1));
  },
  /** Lights an element up, then clicks it with the mouse. */
  async press(expr) {
    if (!(await t.glow(expr)) && (await ev("document.body.innerText.includes('refused to connect') || document.body.innerText.includes('can’t be reached')"))) {
      await ensureServer(); await send("Page.reload"); await waitFor("document.readyState === 'complete'"); await sleep(2500); await drawCaption();
    }
    if (!(await t.glow(expr))) {
      console.log(`    (could not find what to click on ${await ev("location.pathname")}: ${(await ev("document.body.innerText.slice(0, 120).replace(/\\n+/g, ' / ')")) ?? ""})`);
      return false;
    }
    await pause(1000);
    const p = JSON.parse(await ev(`(() => { const r = (${expr}).getBoundingClientRect(); return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); })()`));
    // On a phone-sized screen a mouse click at a point can miss (the page scrolls under it), so the element is clicked directly.
    if (PHONE) await ev(`((${expr}).click(), 1)`);
    else for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: 1 });
    return true;
  },
  /** Presses one key on the keyboard ("?", "/", "c", "Enter", "Escape"), like a person. */
  async key(name) {
    const special = { Enter: { code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }, Escape: { code: "Escape", windowsVirtualKeyCode: 27 } }[name];
    const down = special ? { key: name, ...special } : { key: name, text: name };
    await send("Input.dispatchKeyEvent", { type: special ? "rawKeyDown" : "keyDown", ...down });
    if (special?.text) await send("Input.dispatchKeyEvent", { type: "char", key: name, text: special.text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, ...(special ?? {}) });
    await pause(700);
  },
  /** Types like a person, one letter at a time. */
  async type(expr, text, secret = false) {
    await t.glow(expr); await ev(`(() => { const el = ${expr}; el.focus(); el.select?.(); return 1; })()`); await pause(350);
    for (const ch of text) { await send("Input.insertText", { text: ch }); await sleep((secret ? 30 : 75) * SLOW); }
    await pause(500);
  },
  pick: (label, value) => ev(`(() => { const el = ${t.field(label)}.querySelector('select'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`),
  async signIn(email) {
    // A second try covers the dev server reloading the page while it prepares files on a cold start.
    // Blocks sign-in can take 40 s or more when the platform is slow, so each try waits 75 s.
    for (let attempt = 1; attempt <= 3; attempt++) {
      await t.go("/login", `!!document.querySelector("input[type=email]")`);
      await sleep(attempt === 1 ? 500 : 2500);
      await t.type(`document.querySelector('input[type=email]')`, email);
      await t.type(`document.querySelector('#login-password')`, env.DEMO_PASSWORD, true);
      await t.press(`document.querySelector('button[type=submit]')`);
      if (await waitFor(`location.pathname !== "/login"`, 75000)) { await sleep(2500); await drawCaption(); return; }
      const message = await ev(`document.querySelector('.alert')?.innerText ?? ''`);
      if (message || attempt === 3) throw new Error(`sign-in failed for ${email}${message ? `: ${message}` : ""}`);
      console.log("    (sign-in got no answer, trying once more)");
    }
  },
  async signOut() {
    // The member page (/me) has its own Log out button instead of the staff user menu.
    if (await ev(`!!document.querySelector('.portal')`)) {
      await t.press(t.byText(".portal-head-actions button", "Log out")); await waitFor(`location.pathname === "/login"`); await sleep(1500); await drawCaption(); return;
    }
    await t.press(`document.querySelector('.user-menu-trigger')`); await pause(1000);
    if (await ev(`!!(${t.byText("[role=menuitem]", "Log out")})`)) await t.press(t.byText("[role=menuitem]", "Log out"));
    // If the menu didn't open (it happens on a phone-sized screen), log out the way the menu does.
    else await ev(`import("/src/lib/blocks/auth.ts").then((m) => m.logout()).then(() => { location.href = "/login"; return 1; })`);
    await waitFor(`location.pathname === "/login"`); await sleep(1500); await drawCaption();
  },
  /** Puts a file into a file input, as if the person picked it. */
  async setFile(selector, filePath) {
    const { root } = await send("DOM.getDocument", { depth: -1 });
    const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector });
    await send("DOM.setFileInputFiles", { nodeId, files: [filePath] });
  },
  // On a phone the menu is an icon rail without words, so the link is also found by its address.
  async menu(label, path) { await t.press(`(${t.byText("aside a, aside button", label)}) ?? document.querySelector('aside a[href=${JSON.stringify(path)}]')`); await waitFor(`location.pathname === ${JSON.stringify(path)}`); await sleep(2200); await drawCaption(); }
};

// ---- warm up: the first load of a cold dev server may reload the page once ----
await send("Page.navigate", { url: `${BASE}/login` });
await waitFor(`!!document.querySelector("input[type=email]")`, 30000);
await sleep(server ? 6000 : 1500);

// ---- play ----
console.log(`Pulse Studio demo · ${picked.length} chapter(s) · ${BASE}`);
let failed = false;
for (const chapter of picked) {
  console.log(`\n${chapter.title}`);
  await ensureServer();
  try { await chapter.run(t); }
  catch (error) {
    failed = true; console.log(`  stopped: ${error.message}`);
    // A picture of the screen at the moment it stopped, for finding the cause.
    try { const shot = await send("Page.captureScreenshot", { format: "png" }); const file = path.join(os.tmpdir(), "pulse-demo-stopped.png"); fs.writeFileSync(file, Buffer.from(shot.data, "base64")); console.log(`  screenshot: ${file}`); } catch {} await t.caption("এখানে আটকে গেছে", error.message, true); await pause(5000); break; }
}
if (!failed) {
  current = { n: "✓", text: "Demo শেষ", sub: picked.map((c) => c.title).join(" · ") }; await drawCaption(); await pause(8000);
}
console.log(`\n${failed ? "Demo stopped early." : "Demo finished."}${pageErrors.length ? " Page errors: " + pageErrors.join(" || ") : ""}`);
ws.onclose = null;
ws.close();
finish(failed ? 1 : 0);
