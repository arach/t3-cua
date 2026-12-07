import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run, SERVER_NAME } from "../scripts/install.mjs";

async function sandbox() {
  const home = await mkdtemp(join(tmpdir(), "t3-scout-"));
  return { home, env: { HOME: home } };
}

test("install keeps existing settings and servers, adds scout-computer, skills and launcher", async () => {
  const { home, env } = await sandbox();
  const settingsPath = join(home, ".t3", "userdata", "settings.json");
  await mkdir(join(home, ".t3", "userdata"), { recursive: true });
  const existing = {
    theme: "dark",
    mcpServers: {
      playwright: { command: "npx", args: ["@playwright/mcp@latest"] },
      linear: { enabled: true, transport: { type: "http", url: "https://mcp.linear.app/mcp", headers: [] } },
    },
  };
  await writeFile(settingsPath, JSON.stringify(existing));

  await run([], env, () => {});

  const settings = JSON.parse(await readFile(settingsPath, "utf8"));
  assert.equal(settings.theme, "dark");
  assert.deepEqual(settings.mcpServers.playwright, existing.mcpServers.playwright);
  assert.deepEqual(settings.mcpServers.linear, existing.mcpServers.linear);
  const launcher = join(home, ".openscout", "t3", "run-scout-computer-mcp.sh");
  assert.deepEqual(settings.mcpServers[SERVER_NAME], { command: launcher, args: [] });
  assert.ok((await stat(launcher)).mode & 0o100, "launcher is executable");
  assert.ok(existsSync(join(home, ".claude", "skills", "scout-computer-use", "SKILL.md")));
  assert.ok(existsSync(join(home, ".agents", "skills", "scout-computer-use", "SKILL.md")));

  // Re-running is idempotent.
  await run([], env, () => {});
  assert.deepEqual(JSON.parse(await readFile(settingsPath, "utf8")), settings);
});

test("install creates settings when T3 has none yet; uninstall removes only what it added", async () => {
  const { home, env } = await sandbox();
  await run([], env, () => {});
  const settingsPath = join(home, ".t3", "userdata", "settings.json");
  assert.ok(JSON.parse(await readFile(settingsPath, "utf8")).mcpServers[SERVER_NAME]);

  await run(["--uninstall"], env, () => {});
  assert.deepEqual(JSON.parse(await readFile(settingsPath, "utf8")), { mcpServers: {} });
  assert.ok(!existsSync(join(home, ".claude", "skills", "scout-computer-use")));
  assert.ok(!existsSync(join(home, ".openscout", "t3", "run-scout-computer-mcp.sh")));
});

test("dry run changes nothing", async () => {
  const { home, env } = await sandbox();
  const lines = [];
  await run(["--dry-run"], env, (line) => lines.push(line));
  assert.ok(lines.every((line) => line.startsWith("Would ")));
  assert.ok(!existsSync(join(home, ".t3")));
});

test("refuses to overwrite settings that aren't valid JSON", async () => {
  const { home, env } = await sandbox();
  await mkdir(join(home, ".t3", "userdata"), { recursive: true });
  await writeFile(join(home, ".t3", "userdata", "settings.json"), "{ nope");
  await assert.rejects(run([], env, () => {}), /not valid JSON/);
});

test("T3CODE_HOME is honored", async () => {
  const { home, env } = await sandbox();
  const t3Home = join(home, "custom-t3");
  await run([], { ...env, T3CODE_HOME: t3Home }, () => {});
  assert.ok(existsSync(join(t3Home, "userdata", "settings.json")));
});
