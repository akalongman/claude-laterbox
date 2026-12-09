# Laterbox: an uninstall from a session removes the terminal link

Status: approved by the owner on 2026-12-09. A short note for one small
change. Amends `2026-10-16-laterbox-0.3.0-design.md` (the terminal
link, R5); the rest stays as that document.

## Why

Worked example. On Linux a person has `~/.local/bin/later`, a link to
`<data>/bin/later`, which links to the plugin's script (`<data>` is the
plugin's data folder). They uninstall laterbox. Claude Code deletes the
data folder, the first link now leads nowhere, and `later` answers "command
not found" until they remove the link by hand, as the README tells them.

Since Claude Code 2.1.333 a module hears `session.end` with the reason
`unload` when its plugin alone is turned off or uninstalled and the session
goes on.

## What

1. At `session.start` the module keeps the data folder's path, read from
   `$.process.hookEnv()`. On `session.end` with the reason `unload` it runs
   the engine's new `unlink` with that path as `CLAUDE_PLUGIN_DATA`, bounded
   at one second (the event allows 1.5 seconds for every hook together). A
   failed run is ignored, and `next(e)` runs on every path. The module does
   not ask for the path again at unload: that call makes the folder, which
   an uninstall has just deleted.
2. The engine's `unlink` removes `~/.local/bin/later` only when all of
   these hold: the platform is Linux or macOS; it is a symbolic link; it
   leads nowhere; and its text is `<D>/bin/later`, where `<D>` has the data
   folder's name and lies in the folder the data folder lies in. The two
   parent folders are compared as folders, so a link written through
   another path to the same place counts, as when several configuration
   folders share one plugin folder. It prints `later: removed the terminal
   command ~/.local/bin/later.`, which the module shows as a toast.
3. So a plugin that is only turned off keeps its link: the data folder
   stays and the link still leads to the script. An uninstalled one loses
   it. The README's Uninstall section says when the link goes by itself and
   keeps the manual `rm` for the other cases.

There is no setting. `laterbox.terminal` set to `off` still removes the
link at the next session start, as before.

## Limits

- A session hears `unload` at once when its own `/plugin` screen turns the
  plugin off or uninstalls it, and otherwise when it reloads its plugins
  (`/reload-plugins`). An uninstall from a terminal reaches no open
  session, and a session that ends is told another reason. The link then
  stays, as today.
- An uninstall that keeps the plugin's data (`--keep-data`, or the
  `/plugin` screen's "uninstall and keep its data") looks like a turn-off
  to the rule: the data folder stays, the link still leads to the copy of
  the plugin left on disk, and the link stays.
- The host does not raise `unload` when an organization's policy or a crash
  takes the plugin out.

## Approaches

- A, the engine decides, run from the unload hook. Chosen: the rule for
  "this link is the plugin's" stays in the engine, beside the one that
  makes the link, and under the engine suite.
- B, the module removes the link through the host's file calls. No process,
  but a second copy of the ownership rule in the module.
- C, remove the link on every unload. Turning the plugin off for one
  project would take the terminal command away from every other project.

## Proof

- Engine suite: an own link that leads nowhere is removed and announced; an
  own link that still leads to the script, a foreign link, a foreign link
  that leads nowhere, a regular file and a missing one are left alone; an
  own link written through another path to the same folder is removed.
- Module tests: `unload` runs `unlink` with the kept path and passes the
  event on; every other reason runs nothing; a failed or slow run still
  passes the event on; the toast appears only when the engine printed the
  line.
- `claude plugin validate . --strict` and every CI job.
- A probe on 2.1.340 with a scratch plugin, in a configuration folder of
  its own. After a turn-off and after an uninstall from another process,
  the open session heard `unload` at its next `/reload-plugins`. At the
  uninstall the data folder was already gone when the hook ran, a child
  process still started, and the cached copy of the plugin was kept,
  marked as orphaned. Without a reload the session heard nothing.
- A live run on 2.1.340 of this change under another plugin name, with a
  home folder of its own: after a turn-off the hook's run printed nothing
  and the link stayed; after an uninstall it removed the link in 17 ms and
  the toast appeared.
- After the release, the `/plugin` screen of an interactive session on
  2.1.340, with the same copy under another plugin name: a turn-off ran
  the hook at once and the link stayed; an uninstall that kept the data
  did the same; an uninstall that deleted the data removed the link in
  14 ms and the toast appeared.
- Not checked: 2.1.339 itself; an install from GitHub, whose
  script runs from the cached copy (if that copy is gone at unload, the run
  fails and the link stays, as today).
