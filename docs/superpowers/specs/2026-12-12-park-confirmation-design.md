# Laterbox: a park typed mid-turn is confirmed before the turn ends

Status: approved by the owner on 2026-12-13, after two outside reviews (of
the note, then of its plan). A short note for one small change to
0.6.2, whose behavior `2026-11-20-laterbox-0.4.0-design.md` and
`2026-12-08-park-notice-design.md` describe; everything else stays as they
say.

## Why

An illustration. A turn runs two shell commands. A few seconds in, the
person types `/later check the export totals` and presses Enter. The prompt
box empties and nothing else changes on screen until the turn ends, when the
typed line and `later: parked -> ...` show together. A person who doubts the
note was taken types it again and parks a duplicate.

Measured on Claude Code 2.1.346, in a terminal: with `/later` typed during
the first of two shell commands, the second command started 6.0 s after
Enter and the command's rows became visible at 15.7 s, with the reply. A
separate probe mod with an immediate command of its own showed the same for
a reply that streams text and for a text marked for the person alone, while
its toast and its status line were on screen within 0.4 s. The reading that
fits is that the host holds an immediate command's rows until the turn ends;
whether it adds them late or draws them late was not established. When the
note reaches the queue file was not measured here: the rewrite comes first
and takes one to three seconds by default, longer in `fork` mode.

## What

1. When a `/later <note>` run finishes in an interactive session, whatever
   started the run, the module makes one toast call with the first line the
   command prints: the parked line with its `(typed: ...)` suffix, or the
   refusal. The call names `place: 'bar'` and one fixed key, and leaves the
   time and the priority at the host's defaults. The park notice of the
   2026-12-08 design stays with the row, because the bar has one row.
2. The key makes a later call replace an earlier line where it stands
   (measured: without a key the first line stayed). Each call is made when
   its own run finishes: there is no queue, no replay and nothing kept
   across sessions.
3. The call must not fail the command. In the unit kit on 2.1.346 it
   returned normally in every adverse case tried: a denied call, a call with
   no hook beneath and an invalid key were reported as dropped, and a hook
   that threw was skipped. The call still sits alone in a `try`/`catch`, as
   the missing-bash toast does today, so the command's answer and its hidden
   note never depend on it.
4. The new call is not made for a bare `/later` (the pane or the listing
   answers), for the pane's own add (its status line says it), for the queue
   tool, or in a session that is not interactive. A `/later <note>` run
   while the pane is open still makes it. The module's other toasts stay.
5. The README's `/later <note>` section says that the command starts at
   once, that its row shows when the turn ends, and that a line by the
   prompt confirms it in between; the call-by-call list gains the toast.
   Checked and left as they are: the README's opening lines and command
   table, the manifest's description and the skill's text, which say that a
   note is parked without waiting for the turn.

There is no setting and the Claude Code floor stays at 2.1.339 (the host's
changelog adds `place` and `key` in 2.1.333). The change is one call in the
command's hook; taking it out restores the behavior of 0.6.2.

## Known limits

The line is best effort; the row at the turn's end is the record.

- It can be late or never seen. The bar shows one line at a time: behind
  another plugin's line that stayed 20 s, ours (without a key) waited
  17.6 s, and a host notice held the bar at session start. The host's
  reference adds that a bar held by a pane or the diff panel makes lines
  wait, that a later park replaces a waiting one, and that a plugin's lines
  leave when it unloads.
- It comes when the run finishes, not when Enter is pressed: after the
  rewrite and the write.
- It also shows on an idle run, under the row that appears at once. The
  session's state, read from inside the command's hook, was `busy` in every
  sample, one of them 10 s after a turn ended, so it does not tell the two
  cases apart.
- A line longer than the row is cut with an ellipsis (seen at 100 and at 56
  columns).
- On the probe mod, `claude plugin validate --strict` passed and listed "may
  draw a footer line with no plugin name". How the plugin directory's review
  reads that line is not known.

## Approaches

- A, a box toast. It does not wait behind other plugins' lines, but it sits
  in the far top corner, wraps, repeats the plugin's name above a line that
  starts with `later:`, and covers transcript text.
- B, a bar line. Chosen by the owner after seeing both on screen: one line,
  directly above the prompt, at the price of the limits above.
- C, the status line: pinned until cleared and drawn with a warning sign.
- D, a log row: in the probe it landed inside the running tool's row, and
  the command's own row still followed when the turn ended.
- E, refusing a repeated note: it hides the duplicate, not the silence.

Not in this design, as an option: showing the line only while a turn runs,
by hooking the start and the end of every turn. It removes the idle
duplicate at the price of two hooks that run on every turn.

## Proof

- The test world records bar lines apart from box toasts, each bar line
  with its options, and refused toasts apart from both, so the existing
  assertions that a park raises no box toast keep their meaning.
- Module tests: two parks in one interactive session raise two calls with
  `place: 'bar'`, the same key and no time or priority; a refusal raises its
  line; a park that carries a notice raises the first line alone, the notice
  staying in the answer; a run another plugin starts raises one; a session
  that is not interactive, a bare `/later`, the pane's add and the queue
  tool raise none; a refused toast is attempted once, leaves the answer and
  the hidden note as they were and runs the engine once. None of these
  cases raises a box toast.
- `claude plugin validate . --strict` and `claude plugin test .` on the
  changed plugin, in both CI jobs that run the module (the floor and the
  newest host), once the branch is pushed.
- Live, only after a release, since the tests cannot see what a terminal
  draws: with the rewrite off, a turn of two shell commands and
  `/later <note>` typed during the first; the bar line when the run
  finishes, the row at the turn's end, and a second park replacing the line.
- Not checked: the floor version live, and any surface but the terminal.
