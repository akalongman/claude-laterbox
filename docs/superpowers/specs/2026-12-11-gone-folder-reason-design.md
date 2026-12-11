# Laterbox: a failed start names a session folder that is gone

Status: approved by the owner on 2026-12-11. A short note for one small
change. Amends `2026-10-16-laterbox-0.3.0-design.md` (R4, 4.2); the rest
stays as that document.

## Why

Worked example. A session starts in a git worktree, `.worktrees/fix-login`,
and a cleanup step at the end of the work removes that worktree while the
session is still open. The next `/later` or queue tool call fails with
"laterbox's files are incomplete; reinstall the plugin", although every file
of the plugin is in place.

The engine runs in the session's folder (`$.process.run` takes it by
default), so the start fails before the script runs, and the runtime reports
`spawn <program> ENOENT`, which names the program, not the folder.
`failureKindOf` read every start the system rejected for a reason it did not
name (neither a refusal nor a timeout) as the program missing: the bash under
Git's bash, the script when started directly. 4.2's "anything else" reason
had no branch that produced it. The 0.3.0 run's review saw this case and left
it out of that task's scope.

## What

1. After a rejected start, the module asks `$.fs.exists` whether the
   session's folder and the program the run started are there, and the kind
   follows from what it finds:
   - the folder is gone: "the session's folder `<folder>` no longer exists;
     restart Claude Code in a folder that exists";
   - else the program is gone: the bash's reason under Git's bash, and
     "laterbox's files are incomplete; reinstall the plugin" when the script
     was started directly, as before;
   - else: 4.2's "anything else", "the queue engine could not run; start
     Claude Code with --debug for details".
2. A refusal and a timeout keep their kinds whatever the checks find, since
   the system named those.
3. A check that is refused or fails finds nothing gone, so a kind is never
   named on a guess; a session folder that cannot be read is not checked.
4. Unchanged: the raw message goes to the debug log only, an exit (127 or
   any other) is read as before, and a run that works makes no extra call.

There is no setting; reverting the commit undoes the change.

## Approaches

- A, name every start rejected for an unnamed reason `other`, the `--debug`
  reason. It matches 4.2 as written, but tells the person nothing they can
  act on in the case that happens most.
- B, check the folder and the program after a rejected start. Chosen: each
  kind is named from what is found, and only a failed start pays for it.

## Proof

- Module tests, `hooks/failure.test.ts`: a gone folder under both launchers,
  a gone program under both, both gone (the folder is named), nothing gone
  (`other`), a refused start in a gone folder (still `refused`), and the new
  reason.
- Module tests, `hooks/register.test.ts`: a run that cannot start in a
  deleted folder names the folder; with nothing gone, or with the checks
  refused, the reason points to the debug log; the bash test now removes the
  bash after the session's search found it. The test world's default now
  holds the session's folder, as a real session's does.
- A mutation check: placing the folder check before the refusal, or counting
  a refused check as gone, each turns one test red.
- `claude plugin validate . --strict` passes.
- Not checked: a live session whose folder is removed (the runtime's exact
  rejection text for a missing folder was not read, and the kind does not
  depend on it); Windows.
