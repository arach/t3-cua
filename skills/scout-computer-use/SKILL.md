---
name: scout-computer-use
description: Use Scout to see and drive native Mac apps, real signed-in browsers (Chrome, Safari) and windows on the operator's Mac, through the scout-computer MCP server's scua_* tools. Use when a task needs an app or browser that T3 Code's own preview_* or device_* tools can't reach.
---

# Scout computer use

The `scout-computer` MCP server gives you Scout's computer-use tools (`scua_*`).
They work on the operator's Mac through the Scout Computer app.

## Pick the right tool

- **A local dev server or any web page that needs no sign-in:** use T3 Code's
  own `preview_*` browser tools when you have them. They are faster and show
  up next to the thread.
- **iOS Simulator or Android:** use T3 Code's `device_*` tools when you have them.
- **A site where the operator is signed in, or a real Chrome or Safari:**
  use `scua_browser_*`. You don't need a lease.
- **A native Mac app** (Xcode, Simulator chrome, Figma, Notes, your own built app):
  use a drive lease on the agent screen, described below.
- **Arranging windows** (tile, stage, spread across displays): `scua_wm_*`.
  You don't need a lease, and it never steals focus.

## Drive a native app

1. `scua_status`. If Scout Computer is not running or lacks permissions,
   stop and tell the operator what it reports. Don't work around it.
2. `scua_drive_begin` with a short `task`, `targets: ["agent-screen", "BUNDLE_ID"]`
   and `tiers: ["read", "act"]`. Name apps by bundle id (for example
   `com.apple.TextEdit`), never by display name. The default screen is the
   off-screen agent screen, so you won't take over the operator's mouse or
   keyboard. Use `screen: "live"` only when the operator asked you to act
   on what's in front of them.
   If the receipt's `consent` is `pending`, the operator has been asked at the
   Mac. Tell them in one line and retry; calls answer `lease_pending` until
   they decide.
3. `scua_layer_open` with the app's `bundleId` to move its windows onto the
   agent screen.
4. Loop: `scua_layer_snapshot` or `scua_screenshot` to look, `scua_inspect` for
   the UI tree, then `scua_act` (click, type, key, scroll, drag, ax_press,
   ax_set, ocr). Look again after every act. Never act on a guess about where something is.
5. `scua_drive_note` to leave a short progress note on long tasks.
6. Always finish with `scua_drive_release` and a one-line `summary`, even
   when the task failed. `scua_layer_close` first, if you opened a layer, to
   hand the windows back.

## Drive a browser

1. `scua_browser_status`, then `scua_browser_open` with a URL.
   `adapter: "scout-native"` drives a managed Chrome (`scua_browser_profiles`
   lists profiles), `"scout-companion"` uses the operator's open signed-in
   tabs, and `"scout-safari"` drives Safari.
2. `scua_browser_snapshot` to read the page, then `scua_browser_click` or
   `scua_browser_fill` by CSS selector or visible label, then snapshot again.
3. `scua_browser_screenshot` when the operator should see the result.
4. `scua_browser_close` when you're done with tabs you opened.

## Rules

- Don't buy anything, send messages, delete data, or change account settings
  unless the operator asked for that exact action in this thread.
- Don't type passwords or one-time codes. Ask the operator to sign in.
- When a call fails, say which call failed and what it returned. Don't quietly
  switch to another way, such as AppleScript or a headless browser.
- Show the operator what you saw: attach the final screenshot when it matters.
