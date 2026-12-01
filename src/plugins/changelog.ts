/**
 * changelog.ts — one file that records every change to The Girl (1 Dec 2026)
 *
 * protocols/changelog.md, newest at the bottom, one entry per change:
 *   2026-12-01 18:40 UTC · the girl · SOUL.md rewritten (+6 −3 lines)
 *   2026-12-01 19:22 UTC · operator · code deployed: 9dcfc38 girl math in chat …
 *   2026-12-02 06:01 UTC · operator · .env: TRADING_ENABLED false → true
 *
 * How: every 10 minutes (and 1 minute after each start) it compares the watched
 * files with their last known state (assets/changelog_state.json). Only that
 * something changed is logged, with line counts — no diffs; the full history is in
 * git and in knowledge/soul-backups/. It doesn't
 * matter who changed a file or how — every change is caught.
 *
 * Watched, and who is named:
 *   the girl  knowledge/SOUL.md, protocols/body_crystallization.txt,
 *             protocols/avatar_crystallization.txt, a new avatar_weekXX.jpg
 *   operator  src/character.ts, knowledge/*.md rule and girl-math files,
 *             code in src/plugins (file and line counts + the git
 *             commit), selected .env settings (secrets: only "changed", never the value),
 *             assets/operator_note.md (only "updated", the text stays on the server)
 *   by field  the trading stop (assets/trading_halt.json): set by …, lifted
 *   system    every restart, with the code version (git commit) it runs
 *
 * The weekly reckoning pushes protocols/ to GitHub, so the log travels with the repo.
 * protocols/changes.md (SOUL rewrites only, written by weekly-reckoning.ts) stays as it is.
 */

import { type IAgentRuntime, type Plugin } from "@elizaos/core";
import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const ROOT = process.cwd();
const LOG_PATH = path.join(ROOT, "protocols", "changelog.md");
const STATE_PATH = path.join(ROOT, "assets", "changelog_state.json");
const TMP_DIR = path.join(ROOT, "assets", "changelog_tmp");
const INTERVAL_MS = 10 * 60 * 1000;
const MAX_DIFF_LINES = 80;

type Who = "the girl" | "operator" | "system";
interface Watch { file: string; who: Who; label: string; diff: boolean; private?: boolean }

const WATCH: Watch[] = [
  { file: "knowledge/SOUL.md", who: "the girl", label: "SOUL.md", diff: true },
  { file: "protocols/body_crystallization.txt", who: "the girl", label: "body crystallization", diff: true },
  { file: "protocols/avatar_crystallization.txt", who: "the girl", label: "avatar crystallization", diff: true },
  { file: "src/character.ts", who: "operator", label: "character file", diff: true },
  { file: "knowledge/transaction_rules.md", who: "operator", label: "transaction rules", diff: true },
  { file: "knowledge/girl_math_principles.md", who: "operator", label: "girl math principles", diff: true },
  { file: "knowledge/girl_math_core.md", who: "operator", label: "girl math core", diff: true },
  { file: "assets/operator_note.md", who: "operator", label: "note to her (assets/operator_note.md)", diff: false, private: true },
];

// .env keys whose VALUE may be logged; any other key is logged as "changed" only.
const ENV_PUBLIC = new Set([
  "TRADING_ENABLED", "TRADING_MAX_USDC_PER_DAY", "TRADING_EXTRA_PROGRAMS", "WEWILDER_ADDRESS", "SOLANA_PUBLIC_KEY",
  "ANTHROPIC_LARGE_MODEL", "ANTHROPIC_SMALL_MODEL", "OLLAMA_EMBEDDING_MODEL", "FARCASTER_DRY_RUN", "BLUESKY_HANDLE",
  "BLUESKY_ENABLE_POSTS", "BLUESKY_ENABLE_REPLIES", "BLUESKY_POST_INTERVAL_MIN", "BLUESKY_POST_INTERVAL_MAX", "BLUESKY_DRY_RUN",
  "FARCASTER_ENABLE_ACTION_PROCESSING", "FARCASTER_ACTION_INTERVAL",
]);

interface State {
  files: Record<string, { hash: string; text?: string } | null>;
  plugins: Record<string, string>;
  env: Record<string, string>;      // public keys: value; others: hash
  avatars: string[];
  halt: string | null;
  commit: string | null;
}

const sha = (s: string | Buffer) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 16);
const now = () => new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";
const readText = (rel: string): string | null => { try { return fs.readFileSync(path.join(ROOT, rel), "utf-8"); } catch { return null; } };

function readState(): State | null {
  try { return JSON.parse(fs.readFileSync(STATE_PATH, "utf-8")); } catch { return null; }
}
function writeState(s: State): void {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify(s));
}

function append(lines: string[]): void {
  if (!lines.length) return;
  fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
  if (!fs.existsSync(LOG_PATH)) {
    fs.writeFileSync(LOG_PATH, "# Changelog\n\n*Every change to The Girl, as it was noticed (checked every 10 minutes). Who: the girl = she changed it herself; operator = changed on the server or in the repo; system = restarts. Secrets are never written here.*\n\n");
  }
  fs.appendFileSync(LOG_PATH, lines.join("\n") + "\n");
}

async function unifiedDiff(before: string, after: string): Promise<{ text: string; plus: number; minus: number }> {
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const a = path.join(TMP_DIR, "before"), b = path.join(TMP_DIR, "after");
  fs.writeFileSync(a, before); fs.writeFileSync(b, after);
  let out = "";
  try { out = (await run("diff", ["-u", a, b])).stdout; }
  catch (e: any) { out = e?.stdout ?? ""; }   // diff exits 1 when files differ
  const body = out.split("\n").slice(2).filter((l) => l !== "");
  const plus = body.filter((l) => l.startsWith("+")).length, minus = body.filter((l) => l.startsWith("-")).length;
  const shown = body.slice(0, MAX_DIFF_LINES);
  if (body.length > MAX_DIFF_LINES) shown.push(`… ${body.length - MAX_DIFF_LINES} more lines`);
  return { text: shown.join("\n"), plus, minus };
}

function readEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  const raw = readText(".env") ?? "";
  for (const line of raw.split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = ENV_PUBLIC.has(m[1]) ? m[2].trim() : sha(m[2].trim());
  }
  return out;
}

function pluginHashes(): Record<string, string> {
  const dir = path.join(ROOT, "src", "plugins");
  const out: Record<string, string> = {};
  try { for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".ts"))) out[f] = sha(fs.readFileSync(path.join(dir, f))); } catch { /* none */ }
  return out;
}

const avatars = (): string[] => { try { return fs.readdirSync(path.join(ROOT, "protocols")).filter((f) => /^avatar_week\d+\.jpg$/.test(f)).sort(); } catch { return []; } };
const haltText = (): string | null => readText("assets/trading_halt.json");

async function commit(): Promise<string | null> {
  try { return (await run("git", ["log", "-1", "--format=%h %s"], { cwd: ROOT })).stdout.trim() || null; } catch { return null; }
}

async function snapshot(): Promise<State> {
  const files: State["files"] = {};
  for (const w of WATCH) {
    const t = readText(w.file);
    files[w.file] = t === null ? null : { hash: sha(t), ...(w.diff ? { text: t } : {}) };
  }
  return { files, plugins: pluginHashes(), env: readEnv(), avatars: avatars(), halt: haltText(), commit: await commit() };
}

async function check(runtime: IAgentRuntime, startup: boolean): Promise<void> {
  const prev = readState();
  const cur = await snapshot();
  const t = now();
  const lines: string[] = [];
  if (!prev) {
    lines.push(`- ${t} · system · changelog started — code version ${cur.commit ?? "unknown"}, watching SOUL, character file, rules, plugins, .env settings, avatars, trading stop`);
    append(lines); writeState(cur); return;
  }
  if (startup) lines.push(`- ${t} · system · The Girl started — code version ${cur.commit ?? "unknown"}`);

  for (const w of WATCH) {
    const a = prev.files[w.file] ?? null, b = cur.files[w.file] ?? null;
    if (a?.hash === b?.hash) continue;
    if (!a && b) { lines.push(`- ${t} · ${w.who} · ${w.label} created`); continue; }
    if (a && !b) { lines.push(`- ${t} · ${w.who} · ${w.label} removed`); continue; }
    if (w.private || !w.diff || a?.text === undefined || b?.text === undefined) { lines.push(`- ${t} · ${w.who} · ${w.label} updated`); continue; }
    const d = await unifiedDiff(a.text, b.text);
    lines.push(`- ${t} · ${w.who} · ${w.label} ${w.label === "SOUL.md" ? "rewritten" : "changed"} (+${d.plus} −${d.minus} lines)`);
  }

  const added = Object.keys(cur.plugins).filter((f) => !(f in prev.plugins));
  const removed = Object.keys(prev.plugins).filter((f) => !(f in cur.plugins));
  const changed = Object.keys(cur.plugins).filter((f) => f in prev.plugins && prev.plugins[f] !== cur.plugins[f]);
  if (added.length || removed.length || changed.length) {
    const parts = [changed.length ? `changed ${changed.join(", ")}` : "", added.length ? `new ${added.join(", ")}` : "", removed.length ? `removed ${removed.join(", ")}` : ""].filter(Boolean);
    lines.push(`- ${t} · operator · code: ${parts.join("; ")}${cur.commit && cur.commit !== prev.commit ? ` — commit ${cur.commit}` : ""}`);
  }

  const keys = new Set([...Object.keys(prev.env), ...Object.keys(cur.env)]);
  for (const k of [...keys].sort()) {
    const a = prev.env[k], b = cur.env[k];
    if (a === b) continue;
    if (a === undefined) lines.push(`- ${t} · operator · .env: ${k} added${ENV_PUBLIC.has(k) ? ` (${b})` : ""}`);
    else if (b === undefined) lines.push(`- ${t} · operator · .env: ${k} removed`);
    else lines.push(`- ${t} · operator · .env: ${k} ${ENV_PUBLIC.has(k) ? `${a} → ${b}` : "changed (value not logged)"}`);
  }

  for (const f of cur.avatars.filter((x) => !prev.avatars.includes(x))) lines.push(`- ${t} · the girl · new face: protocols/${f}`);

  if (prev.halt !== cur.halt) {
    if (cur.halt) {
      let h: any = {};
      try { h = JSON.parse(cur.halt); } catch { /* unreadable */ }
      lines.push(`- ${t} · ${h.by === "the-girl" ? "the girl" : h.by ?? "system"} · trading stop set: ${String(h.reason ?? "").slice(0, 200)}`);
    } else lines.push(`- ${t} · operator · trading stop lifted`);
  }

  append(lines);
  writeState(cur);
  if (lines.length > (startup ? 1 : 0)) runtime.logger?.info({ src: "changelog", entries: lines.filter((l) => l.startsWith("- ")).length }, "Changelog updated");
}

export const changelogPlugin: Plugin = {
  name: "changelog",
  description: "Records every change to The Girl — SOUL, crystallizations, avatar, character file, rules, code, .env settings, trading stop, restarts — in protocols/changelog.md.",
  async init(_config: Record<string, string>, runtime: IAgentRuntime) {
    let busy = false;
    const tick = async (startup = false) => {
      if (busy) return;
      busy = true;
      try { await check(runtime, startup); } catch (err) { runtime.logger?.warn({ src: "changelog", err: String(err) }, "Changelog check failed"); }
      busy = false;
    };
    setTimeout(() => tick(true), 60 * 1000);
    setInterval(() => tick(false), INTERVAL_MS);
  },
};

export default changelogPlugin;
