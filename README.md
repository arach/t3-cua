<p>
  <a href="https://openscout.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/scout-lockup-light.svg" />
      <img src="assets/scout-lockup-ink.svg" alt="Scout" height="28" />
    </picture>
  </a>
</p>

# Scout computer use for T3 Code

Give every T3 Code agent (Claude, Codex, Cursor, OpenCode and the rest) Scout's
computer use: native Mac apps on an off-screen agent screen, real signed-in
Chrome and Safari, and window layout. One command sets it up.

[Install](#install) · [First ask](#first-ask) · [OpenScout](https://openscout.app) · [All integrations](https://github.com/openscout-app)

> **Experimental.** This is a local developer package, and its details may change.

## Install

You need:

- macOS
- Scout, with the Scout Computer app
- T3 Code

Then run:

```bash
git clone https://github.com/arach/t3-cua && cd t3-cua && node scripts/install.mjs
```

- `node scripts/install.mjs --dry-run` shows what would change.
- `node scripts/install.mjs --uninstall` removes it.

Start a new T3 Code thread. Settings → Tools lists `scout-computer`.

## First ask

Ask in plain language from a T3 Code thread:

```text
Open TextEdit on the agent screen, write hello from T3, and show me a screenshot.
```

```text
In my signed-in Chrome, open the Vercel dashboard and tell me which deploy failed.
```

## What it adds

- **A `scout-computer` MCP server** in `~/.t3/userdata/settings.json`. T3 Code
  passes it to every agent session. It runs `scout mcp` with the computer
  profile, which serves only the 32 `scua_*` tools.
- **A `scout-computer-use` skill** in `~/.claude/skills` and `~/.agents/skills`.

## How it works

The installer copies the launcher, `scripts/run-scout-computer-mcp.sh`, to
`~/.openscout/t3/`. The launcher:

- prefers a `scout` CLI on `PATH`
- falls back to `bunx @openscout/scout`
- honors `OPENSCOUT_MCP_BIN` to force a specific Scout executable
- falls back to the default profile on Scout builds that predate the computer
  profile

Native-app acts run under leases that the Scout Computer HUD shows. The
operator can approve or stop each one. By default they run on an off-screen
screen, so the agent doesn't take over your mouse or keyboard.

Paths follow `T3CODE_HOME`, `OPENSCOUT_HOME` and `CLAUDE_CONFIG_DIR`.

## Develop

```bash
npm test
```
