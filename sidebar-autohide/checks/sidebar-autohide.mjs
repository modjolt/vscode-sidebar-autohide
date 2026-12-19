// Starts the built VS Code's own web server with a throwaway profile and opens it in headless Chrome on a
// folder, with the user settings a person would write. The pointer and the keys are real input events, and
// what the window shows is read back: where the side bar and the editor are, and which one has the focus.
// The workbench is the same code as in the desktop app.
//
//   node sidebar-autohide.mjs stock  without the setting the side bar shows beside the editor and stays put
//                                    when the pointer rests on the activity bar  (guard)
//   node sidebar-autohide.mjs hover  "workbench.sideBar.autoHide": true: the side bar starts hidden, opens over
//                                    the editor (the editor keeps its place and width) when the pointer rests on
//                                    the activity bar, and hides when the pointer moves to the editor  (proof)
//   node sidebar-autohide.mjs keys   the same setting: the key for the Explorer opens it over the editor with
//                                    the focus in it, it stays while it has the focus, a click in the editor
//                                    hides it and the editor gets the focus  (proof)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["stock", "hover", "keys"].includes(mode)) {
  console.error("usage: node sidebar-autohide.mjs stock|hover|keys");
  process.exit(2);
}
const app = process.cwd();
const main = path.join(app, "out/server-main.js");
if (!fs.existsSync(main)) {
  console.error("no built VS Code in " + app + " (run the build first)");
  process.exit(2);
}
const browser = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((c) => c && fs.existsSync(c));
if (!browser) {
  console.error("no Chrome/Chromium found; set CHROME");
  process.exit(2);
}

// inside the app's own ignored build folder: a short path, which the server needs for its sockets
fs.mkdirSync(path.join(app, ".build"), { recursive: true });
const dir = fs.mkdtempSync(path.join(app, ".build", "sa-"));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "sa-chrome-"));
const settings = path.join(dir, "data/data/Machine/settings.json");
// the folder and the shared settings beside it: in the temporary folder, outside the app
const root = fs.mkdtempSync(path.join(os.tmpdir(), "sa-ws-"));
const work = path.join(root, "work");
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.mkdirSync(work);
fs.writeFileSync(path.join(work, "a.txt"), "hello\n");
const machine = path.dirname(settings);
const json = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value, null, 2)); };
const base = {
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden", "chat.disableAIFeatures": true, "git.enabled": false,
};
if (mode === "user") {
  json(path.join(machine, "base.json"), { "window.title": "from-base ${activeEditorShort}", "workbench.statusBar.visible": false });
  json(settings, { ...base, "extends": "./base.json", "workbench.statusBar.visible": true });
} else if (mode === "folder") {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}" });
  const shared = path.join(root, "shared");
  json(path.join(shared, "team.json"), { "extends": ["./company.json"], "files.exclude": { "**/hidden.txt": true }, "editor.detectIndentation": false, "[plaintext]": { "editor.tabSize": 7 } });
  // extends team.json back: a loop must not hang or fail
  json(path.join(shared, "company.json"), { "extends": "./team.json", "[plaintext]": { "editor.tabSize": 3 } });
  json(path.join(work, ".vscode/settings.json"), { "extends": "../../shared/team.json", "[plaintext]": { "editor.insertSpaces": false } });
} else {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}", "editor.detectIndentation": false, "editor.tabSize": 5 });
  json(path.join(work, ".vscode/settings.json"), { "files.exclude": { "**/hidden.txt": true }, "[plaintext]": { "editor.tabSize": 6, "editor.insertSpaces": false } });
}

json(settings, { ...base, "workbench.sideBar.autoHide": mode !== "stock" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let log = "";
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: app, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return child;
};
const server = start(process.execPath, [main, "--host", "127.0.0.1", "--port", "0", "--without-connection-token", "--accept-server-license-terms",
  "--server-data-dir", path.join(dir, "data"), "--telemetry-level", "off"], { NODE_ENV: "development", VSCODE_DEV: "1" });
// --no-sandbox: a browser cannot start its own sandbox inside the operating-system sandbox this check runs in
const chrome = start(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
  "--window-size=1280,800", "--user-data-dir=" + profile, "--remote-debugging-port=0", "about:blank"]);
const end = async (code) => {
  for (const child of [chrome, server]) { try { child.kill("SIGKILL"); } catch {} }
  await sleep(1500);
  for (const d of [dir, profile, root]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
  process.exit(code);
};
const fail = (message) => { console.error("FAIL: " + message); return end(1); };
const until = async (what, seconds, f) => {
  for (let i = 0; i < seconds * 4; i++) { const v = await f().catch(() => null); if (v) return v; await sleep(250); }
  console.error(log.slice(-1500));
  await fail(what);
};

const web = await until("the VS Code server did not start", 60, async () => /Extension host agent listening on (\d+)/.exec(log)?.[1]);
const port = await until("the browser did not start", 60, async () => /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)?.[1]);
const page = await until("no browser page", 30, async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, "a.txt");
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");
const box = (selector) => js(`(() => { const e = ${selector}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
const mouse = async (type, x, y, button = "left", clickCount = 1) => send("Input.dispatchMouseEvent", { type, x, y, button, buttons: type === "mouseReleased" ? 0 : (button === "middle" ? 4 : 1), clickCount });
const click = async (b, { button = "left", count = 1 } = {}) => {
  const x = b.x + b.w / 2, y = b.y + b.h / 2;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  for (let c = 1; c <= count; c++) { await mouse("mousePressed", x, y, button, c); await mouse("mouseReleased", x, y, button, c); }
};

const title = () => js("document.title");
const sideBar = () => box(`(() => { const s = document.querySelector(".part.sidebar"); if (!s || getComputedStyle(s).display === "none" || !s.checkVisibility() || s.getBoundingClientRect().width < 20) return null; return s; })()`);
const overlay = () => js(`!!document.querySelector(".part.sidebar.sidebar-overlay")`);
const editor = () => box(`document.querySelector(".part.editor")`);
const activity = () => box(`document.querySelector(".part.activitybar")`);
const focusIn = () => js(`(() => { const a = document.activeElement; return a?.closest(".part.sidebar") ? "sidebar" : a?.closest(".part.editor") ? "editor" : (a?.className || a?.tagName || "none"); })()`);
const fileRow = () => js(`[...document.querySelectorAll(".explorer-folders-view .monaco-list-row .label-name")].some(e => e.textContent === "a.txt")`);
const isMac = /Macintosh/.test(await js("navigator.userAgent"));
const key = async (k, code, keyCode, modifiers) => {
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: keyCode, modifiers });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode, modifiers });
};
const MOD = isMac ? 4 : 2, SHIFT = 8;
const move = (x, y) => send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
const same = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.w - b.w) < 2;

await until("the editor did not open", 90, async () => (await title())?.includes("a.txt"));
await sleep(1500);
const act = await until("no activity bar", 20, activity);
const ed0 = await editor();
// a spot on the activity bar below its icons
const restX = act.x + act.w / 2, restY = act.y + act.h - 60;

if (mode === "stock") {
  const sb = await until("the side bar does not show without the setting", 20, sideBar);
  if (await overlay()) await fail("the side bar shows over the editor without the setting");
  if (ed0.x < sb.x + sb.w - 2) await fail(`the editor (x ${ed0.x}) is not beside the side bar (ends at ${sb.x + sb.w})`);
  await move(restX, restY); await sleep(1500);
  await move(ed0.x + ed0.w / 2, ed0.y + ed0.h / 2); await sleep(1500);
  if (!(await sideBar())) await fail("the side bar hid by itself without the setting");
  if (!same(await editor(), ed0)) await fail("the editor moved without the setting");
  console.log(`OK stock: the side bar stays beside the editor (side bar ${Math.round(sb.w)}px, editor from x ${Math.round(ed0.x)})`);
  await end(0);
}

await sleep(1000);
if (await sideBar()) await fail("the side bar shows at start; with workbench.sideBar.autoHide it starts hidden");
// right after the activity bar: at most the gap the window draws between parts
if (ed0.x < act.x + act.w || ed0.x > act.x + act.w + 16) await fail(`the editor (x ${ed0.x}) does not start right after the activity bar (x ${act.x + act.w})`);

if (mode === "hover") {
  await move(restX, restY);
  const sb = await until("the side bar did not open when the pointer rested on the activity bar", 10, sideBar);
  if (!(await overlay())) await fail("the side bar opened beside the editor, not over it");
  if (!same(await editor(), ed0)) await fail("the editor moved or changed width when the side bar opened");
  if (sb.x < act.x + act.w - 2 || sb.x > act.x + act.w + 16) await fail(`the side bar (x ${sb.x}) is not next to the activity bar`);
  await until("the Explorer in the side bar does not list a.txt", 10, fileRow);
  // the pointer moves over the side bar itself: it stays
  await move(sb.x + sb.w / 2, sb.y + sb.h / 2); await sleep(1200);
  if (!(await sideBar())) await fail("the side bar hid while the pointer was over it");
  // and leaves it for the editor: it hides
  await move(ed0.x + ed0.w * 0.7, ed0.y + ed0.h / 2);
  await until("the side bar did not hide when the pointer moved to the editor", 10, async () => !(await sideBar()));
  if (!same(await editor(), ed0)) await fail("the editor moved when the side bar hid");
  console.log(`OK hover: hidden at start, opened over the editor (${Math.round(sb.w)}px wide, editor stayed at x ${Math.round(ed0.x)}, width ${Math.round(ed0.w)}), hid when the pointer left`);
  await end(0);
}

// keys: the pointer rests in the editor all along
await move(ed0.x + ed0.w * 0.7, ed0.y + ed0.h / 2);
await click({ x: ed0.x + ed0.w * 0.7 - 1, y: ed0.y + ed0.h / 2 - 1, w: 2, h: 2 });
await sleep(500);
await key("E", "KeyE", 69, MOD | SHIFT);
const sb = await until("the key for the Explorer did not open the side bar", 10, sideBar);
if (!(await overlay())) await fail("the Explorer opened beside the editor, not over it");
if (!same(await editor(), ed0)) await fail("the editor moved when the Explorer opened");
await until("the focus is not in the side bar after the key for the Explorer", 10, async () => (await focusIn()) === "sidebar");
// focus in it, pointer elsewhere: it stays
await sleep(1500);
if (!(await sideBar())) await fail("the side bar hid while it had the focus");
await click({ x: ed0.x + ed0.w * 0.7 - 1, y: ed0.y + ed0.h / 2 - 1, w: 2, h: 2 });
await until("the side bar did not hide after a click in the editor", 10, async () => !(await sideBar()));
await until("the editor did not get the focus after the click", 10, async () => (await focusIn()) === "editor");
console.log(`OK keys: the Explorer key opened it over the editor with the focus (${Math.round(sb.w)}px), it stayed while focused, a click in the editor hid it and focused the editor`);
await end(0);
