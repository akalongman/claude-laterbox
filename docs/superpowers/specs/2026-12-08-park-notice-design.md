# Laterbox: a park says when it missed the session's project

Status: approved by the owner on 2026-12-08. A short note for two small
changes and a raised Claude Code floor. Amends
`2026-11-20-laterbox-0.4.0-design.md`; the rest stays as that document.

## Why

Worked example. A session starts in `/home/u/projects/org/billing`, moves
to `/home/u/notes` with a `cd`, and parks "check the export totals" through
the queue tool. Today the answer is `later: parked -> check the export
totals`, a new queue file appears in `/home/u/notes`, and the note is
missing from billing's listing with nothing to show it (seen twice on
2026-11-23). Separately, an exception inside the queue tool's hook reaches
the model as the host's failure text, not as a `later:` refusal.

## What

1. Before an `add` run the module reads `CLAUDE_PROJECT_DIR` from
   `$.process.hookEnv()` and passes it on as `LATER_SESSION_DIR`. A call
   that fails, or answers without the name, passes nothing.
2. The engine's `add`, after the note is stored, prints a second line when
   that folder's queue file is not the one written: `later: this note is in
   /home/u/notes/LATER.local.md, not in the queue of this session's project
   (billing)`. The two are compared as queue files (0.3.0 R5.4), so a move
   inside one repository prints nothing, and a session that did not move
   starts no extra process. Unset, empty or unresolvable, the variable
   changes nothing. The terminal command never sets it.
3. The tool's `add` answer and the `/later <note>` line carry the second
   line after the first; the tool still cuts the note in the first. The
   pane's own add keeps one line: its header names the queue it shows.
4. The queue tool's hook gets a failure handler that answers the refusal
   `later: the queue tool failed (<message>)` and logs the error.
5. The floor moves from 2.1.296 to 2.1.339: the README, the CI floor job,
   and `engines["claude-code"]` in `plugin.json`.

Where a note is parked does not change, nor the pane, nor the terminal
command. There is no setting: the line appears only on a mismatch.

## Approaches

- A, the host's project folder. Chosen: nothing to keep or to go stale. A
  probe on 2.1.339 showed the value stays at the start folder after a move
  while the session's folder and a child's follow it. The call is newer
  than the old floor, whose validator would report it, hence item 5.
- B, the start event's `cwd` kept in state across reloads. Works at the old
  floor, at the price of a state value and a rule for a second start.
- C, every park names its queue. A label alone does not say anything is
  wrong.

## Proof

- Engine suite: `add` with the variable unset, the same folder, a subfolder
  of the same repository, another folder, and a folder that does not exist.
- Module tests: the folder reaches the `add` run; a failed call passes
  none; the tool's answer and the `/later` line carry the second line; a
  hook that throws answers a refusal.
- `claude plugin validate . --strict` and every CI job.
- Not checked: a move into another repository (the probe moved inside
  one), and a live session, which waits for the release.
