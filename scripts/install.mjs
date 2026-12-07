#!/usr/bin/env node
// Install Scout computer use into T3 Code: one MCP server entry that every T3
// agent loads, plus the scout-computer-use skill.
//
//   node scripts/install.mjs              install or update
//   node scripts/install.mjs --dry-run    show what would change
//   node scripts/install.mjs --uninstall  remove the server entry and the skill
//
// Paths: T3CODE_HOME (default ~/.t3), OPENSCOUT_HOME (default ~/.openscout),
// CLAUDE_CONFIG_DIR (default ~/.claude).
import { chmod, copyFile, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SERVER_NAME = "scout-computer";
const SKILL_NAME = "scout-computer-use";
const LAUNCHER = "run-scout-computer-mcp.sh";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function installPaths(env = process.env) {
  const home = env.HOME || homedir();
  const t3Home = env.T3CODE_HOME || join(home, ".t3");
  const scoutHome = env.OPENSCOUT_HOME || join(home, ".openscout");
  return {
    settings: join(t3Home, "userdata", "settings.json"),
    launcher: join(scoutHome, "t3", LAUNCHER),
    // Claude reads $CLAUDE_CONFIG_DIR/skills; Codex, OpenCode and others read ~/.agents/skills.
    skillDirs: [
      join(env.CLAUDE_CONFIG_DIR || join(home, ".claude"), "skills", SKILL_NAME),
      join(home, ".agents", "skills", SKILL_NAME),
    ],
  };
}

/** The settings with the scout-computer server added (or removed). Other keys are kept as they are. */
export function updateSettings(settings, launcherPath, { uninstall = false } = {}) {
  const next = { ...settings };
  const servers = { ...(next.mcpServers ?? {}) };
  if (uninstall) delete servers[SERVER_NAME];
  else servers[SERVER_NAME] = { command: launcherPath, args: [] };
  next.mcpServers = servers;
  return next;
}

async function readSettings(path) {
  if (!existsSync(path)) return {};
  const text = await readFile(path, "utf8");
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${path} is not valid JSON. Fix it first; T3 Code also ignores it until it parses.`);
  }
}

async function writeJsonAtomic(path, value) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.t3-scout-${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`);
  await rename(tmp, path);
}

export async function run(argv = process.argv.slice(2), env = process.env, log = console.log) {
  const dryRun = argv.includes("--dry-run");
  const uninstall = argv.includes("--uninstall");
  const paths = installPaths(env);
  const settings = await readSettings(paths.settings);
  const next = updateSettings(settings, paths.launcher, { uninstall });
  const verb = dryRun ? "Would" : "";
  const say = (line) => log(dryRun ? `${verb} ${line[0].toLowerCase()}${line.slice(1)}` : line);

  if (uninstall) {
    if (!dryRun) {
      await writeJsonAtomic(paths.settings, next);
      for (const dir of paths.skillDirs) await rm(dir, { recursive: true, force: true });
      await rm(paths.launcher, { force: true });
    }
    say(`Removed "${SERVER_NAME}" from ${paths.settings}`);
    say(`Removed the ${SKILL_NAME} skill and the launcher`);
    return;
  }

  if (!dryRun) {
    await mkdir(dirname(paths.launcher), { recursive: true });
    await copyFile(join(repoRoot, "scripts", LAUNCHER), paths.launcher);
    await chmod(paths.launcher, 0o755);
    for (const dir of paths.skillDirs) {
      await mkdir(dir, { recursive: true });
      await copyFile(join(repoRoot, "skills", SKILL_NAME, "SKILL.md"), join(dir, "SKILL.md"));
    }
    await writeJsonAtomic(paths.settings, next);
  }
  say(`Installed the launcher at ${paths.launcher}`);
  say(`Added "${SERVER_NAME}" to ${paths.settings}`);
  for (const dir of paths.skillDirs) say(`Installed the ${SKILL_NAME} skill in ${dir}`);
  if (!dryRun) log("Start a new T3 Code thread to use it. Check it in Settings → Tools.");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
