# Laterbox: a timed-out `fork` rewrite is cut

Status: approved by the owner on 2026-12-09, in its second version after a
review. A short note for one small change. Amends
`2026-10-15-laterbox-0.2.0-design.md` (the rewrite chain); the rest stays
as that document.

## Why

Worked example. With `laterbox.rewrite` set to `fork`, a person in a long
session types `/later chek teh retry limit in that file we talked abot`.
The module asks the session's own model through `$.model.fork` and waits at
most 40 seconds. When the fork is slower than that, the module moves on to
the small model, but the fork keeps running to its end and its tokens are
spent for an answer nobody reads.

## What

1. The timer that ends the 40 second wait also aborts the fork, through the
   `signal` option of the call. A cut fork resolves `aborted`, which the
   chain already treats as no answer.
2. Nothing else in the chain changes: the wait is still raced against the
   timer, so a fork that ignored the signal would still not hold the note;
   the prompt, the acceptance rule, the fall to the small model and then to
   the typed text, and the setting's values stay as they are.
3. Three wordings change with it. The README's `fork` paragraph says the
   request is cut at 40 seconds; it says "the conversation as the session
   last sent it to the model" where it said "the whole conversation" (after
   a compaction that is a summary); and it says that when the first call
   gives no usable answer, the note and the excerpt also go to the small
   model. The option's description in `plugin.json` follows.

To switch the rewrite off, set `laterbox.rewrite` to `off`; `haiku` skips
the fork.

## Approaches

- A, `$.model.complete` with `from` in place of the fork. The first version
  of this note chose it for its reply cap and for dropping the race. A
  review turned it down: by the host's declarations a call with `from` is
  refused in a cloud session, where a fork answers; a reply cap can be
  spent by a model that thinks before it writes, which would send every
  note to the small model; and other plugins' `model.complete` hooks would
  start to hear the call.
- B, keep the fork and cut it at the timer. Chosen: it fixes the one defect
  and changes no other behaviour.
- C, remove the `fork` mode. One mode fewer to explain, but it is the only
  one that reads past the excerpt, and a stored `fork` value would change
  meaning without a word.

## Proof

- Module test: a fork that outlasts 40 seconds has its signal aborted at
  40,000 ms, not before, and the small model's answer is stored. The other
  fork tests stay as they are.
- `claude plugin validate . --strict` on 2.1.339, the floor, and on the
  current release. The `signal` option is absent from the 2.1.333
  declarations and accepted by the 2.1.339 validator.
- A probe on 2.1.339: a fork cut after 1.5 seconds resolved `aborted` at
  1,503 ms and reported no tokens; a signal aborted before the call made no
  request.
- Not checked: what the provider bills for a request cut while it
  generates (the probe read the reported usage only); a long session; the
  released plugin in `fork` mode.
