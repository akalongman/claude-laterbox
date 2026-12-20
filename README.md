# Laterbox

A Claude Code plugin that parks follow-up notes for a later session.
`/later <note>` stores a note at once, even while a turn is running, `/later`
alone opens a pane to work through the parked notes, and `later` reaches the
same queue from any terminal.

![A terminal recording: /later typed while Claude Code works, the parked line on the notification bar, then the pane of parked notes](docs/images/laterbox-demo.gif)

## Install

From a terminal:

```bash
claude plugin marketplace add akalongman/claude-plugins
claude plugin install laterbox@akalongman
```

or inside a session:

```
/plugin marketplace add akalongman/claude-plugins
/plugin install laterbox@akalongman
```

For a team, run the two terminal commands with `--scope project` inside the
repository once and commit the `.claude/settings.json` they write.

### What Claude Code says at install

Two messages can appear at or after install. Neither needs an action.

- **`3 userConfig options not yet set`.** These are the plugin's three
  [settings](#settings). Each has a default, and Laterbox works with the
  defaults until you change one. Claude Code counts a setting as not set
  until a value is stored for it, whether or not it has a default.
- **A hook that Claude Code "couldn't check" and that "may approve or
  rewrite" tool calls** (in `/plugin`, and under Permissions in
  `claude plugin details laterbox@akalongman`). As of Claude Code 2.1.353
  every plugin that ships a hooks module gets this line, whatever the module
  does ([anthropics/claude-code#118257](https://github.com/anthropics/claude-code/issues/118257)).
  Laterbox's module hooks one tool call, its own tool
  `mcp__laterbox__queue`, and never sees a call to another tool;
  [What it runs](#what-it-runs) has the detail. To read the list yourself,
  run `claude plugin validate` on a clone of this repository: it prints
  every hook with its matcher, `tool.call{tool=mcp__laterbox__queue}` among
  them.

Laterbox needs Claude Code 2.1.339 or later; see [Requirements](#requirements).

## What you type

| Where | Command | What it does |
|---|---|---|
| A session | `/later <note>` | Parks the note at once, even while a turn is running, after a model has cleaned its text |
| A session | `/later` | Opens a pane to work through the parked notes |
| A session | "what is parked", "tick off note 2", "park this for later" | The skill `laterbox:notes` lists, parks, closes and drops notes |
| A terminal | `later`, `later <note>`, `later done <n>`, `later drop <n>`, `later all` | The same queue from any shell on Linux and macOS |

At the start of a terminal session a line shows the count of parked notes.

## The queue file

A note goes into a checkbox queue, `LATER.local.md`, at the root of the
project you are in, and stays there until you close or drop it:

```markdown
# Parked notes (`/later`)

- [ ] Rerun the flaky checkout test before the release (2026-10-15 14:05)
- [x] Ask Sam about the deploy window (2026-10-14 09:30)
```

The project root is the repository's root, the main checkout's root for a
worktree, and the folder itself outside a repository. A home folder kept in
git (a dotfiles setup) is the root for itself only: a folder below it without
a repository of its own keeps its own queue. The queue file's name is a
setting, `laterbox.file` (see [Settings](#settings)).

## Using it

### `/later <note>`

The command runs the moment it is typed, also while a turn is in flight.
Before the note is stored a model cleans its text (spelling, grammar, a vague
reference expanded from the last few messages). When every rewrite path
fails, the typed text is stored. The setting `laterbox.rewrite` chooses the
model or turns the rewrite off; [What it sends](#what-it-sends) says what
each choice sends.

The command prints `later: parked -> <note>`; when the stored text differs
from the typed one the line ends with `(typed: <text>)`. While a turn is
running, Claude Code shows a command's output only when that turn ends. So
that a note typed mid-turn is not left unanswered until then, in an
interactive session laterbox also asks for that first line to be shown on
the notification bar above the prompt when the park finishes, for a few
seconds. A note that could not be parked shows its reason the same way. The
bar line is best effort: the bar holds one line at a time, so behind another
notice it can come late or not at all, and the command's output is the
record.

A note is parked in the queue of the folder the session is in at that moment.
When the session has moved since it started and that is another queue file
than the one of the session's project, a second line says so: `later: this
note is in <file>, not in the queue of this session's project (<project>)`.
The tool's `add` answers with the same second line.

The output row reaches the model with the next user message. After a
successful park a hidden note goes with it, saying that the parked text is a
reminder for a later session, not a task for now.

### The pane: `/later` alone

![A note parked with /later in a terminal session, and the pane of parked notes below it](docs/images/laterbox-pane.png)

`/later` alone opens a pane of the parked notes, above the prompt (beside
the transcript in fullscreen), and gives it the keys:

| Key | Action |
|---|---|
| Up, Down, Tab | Move between the notes and the action buttons; once the list is taller than the pane the arrows scroll instead |
| `j`, `k` | Next and previous note, at any length |
| `w`, Enter on a row | Put the note's text at the end of the prompt draft and close the pane; nothing is sent |
| `d` | Mark the note done |
| `x` | Drop the note |
| `a` | Type a new note; it is cleaned and parked as `/later <note>` would |
| Esc | Close the pane |

`d` and `x` act only on a note that still reads as it was listed: when
another writer changed or moved it, the pane says so and reads the queue
again. While open, the pane looks at the queue file every five seconds,
which starts no program, and reads the queue again when the file changed,
after its own changes, when the session moved to another folder, and at
least once a minute. A session that shows no panes, such as
`claude -p "/later"`, prints the list instead.

### Asking in words: the skill

Spoken requests ("what is parked", "do the second parked note", "tick that
note off", "drop note 3", "park this for later") are handled by the skill
`laterbox:notes`, which lists, parks, closes and drops notes through the
plugin's tool `queue` and so through the same engine (see
[What it runs](#what-it-runs)). It asks before it starts work on a parked
note.

### The session-start line

At the start of a terminal session a hook prints the count of parked notes,
names up to three notes parked since the count was last shown, and once a
week lists the oldest five. The line is shown to you only; the model does not
see it.

### The terminal command

From any terminal on Linux and macOS, in a project:

| Command | What it does |
|---|---|
| `later` | List the queue |
| `later <note>` | Park a note as typed (no rewrite) |
| `later done <n>...` | Mark notes done by their list number |
| `later drop <n>...` | Drop notes by their list number |
| `later all` | Count the open notes of every queue under your home folder, up to six levels deep |
| `later -- <note>` | Park text that looks like a subcommand |
| `later --help` | List these forms |

The whole argument string is the note unless it has the exact shape of a
subcommand, so `later done with the migration` parks a note.

On Linux and macOS the session-start hook keeps the command as a link,
`~/.local/bin/later` (see [What it writes](#what-it-writes)). It appears at
the first terminal session start after the install, not at the install, and
an update reaches it at the next session start. When `~/.local/bin/later`
already exists and the plugin did not make it, the session-start message
says so once and leaves that file as it is.

`~/.local/bin` must be on `PATH`. macOS never adds it; Ubuntu and Debian add
it at login when the folder exists; elsewhere add
`export PATH="$HOME/.local/bin:$PATH"` to the shell's startup file. The
session-start message says once when the session's `PATH` lacks it.

## Requirements

### Platforms

The engine, `scripts/later.sh`, reads and writes the queue for every entry
point. It needs bash and git 2.31 or later (`git --version` prints it). Every
other program it calls ships with Linux, stock macOS and Git for Windows
alike, so nothing else needs installing. For its lock it uses `flock` on
Linux when that `flock` takes a wait timeout (util-linux's does, BusyBox's
does not) and a lock folder made with `mkdir` everywhere else.

| Platform | Setup |
|---|---|
| Linux: Debian, Ubuntu | `sudo apt install git` (bash comes with the system) |
| Linux: Fedora | `sudo dnf install git` (bash comes with the system) |
| Linux: Alpine and other BusyBox-based systems | Install bash and git (`apk add bash git` on Alpine). Untested: CI runs no BusyBox target. |
| macOS | git from the Xcode command line tools (`xcode-select --install`); the system's bash 3.2 is enough. Nothing from Homebrew. |
| Windows (native, PowerShell) | Works in the Claude Code CLI: `/later`, the pane, the skill and the session-start line. Needs Git for Windows, which installing plugins already requires; laterbox finds its bash itself, with nothing to set up, and says at session start when it finds none. The terminal command `later` is not available on native Windows. |
| WSL | The Linux rows apply. Use one environment per project, keep the project inside the WSL file system, and never park notes into one queue from WSL and from native Windows: their locks do not see each other. |

CI runs the engine's test suite on Linux, on macOS with the engine limited to
the system folders (`/usr/bin`, `/bin`, `/usr/sbin`, `/sbin`), and on Windows
under Git Bash. BusyBox systems and WSL are untested.

### Claude Code

Laterbox needs Claude Code 2.1.339 or later. `plugin.json` states that range
under `engines`, which Claude Code enforces from 2.1.323: an older release
in that span does not install, update or load the plugin. `/later`, its
pane and the
skill's tool run in the terminal CLI: the plugin's hooks module starts the
engine through process calls that Claude Code's module API marks as CLI only.
The desktop app is untested. The session-start line appears in terminal
sessions only; headless runs, the desktop app, IDE extensions and SDK hosts
skip it.

## What it runs, sends and writes

### What it runs

- A `SessionStart` hook for new sessions:
  `bash "${CLAUDE_PLUGIN_ROOT}/scripts/later.sh" session-start`, with a
  10-second timeout. It prints the session-start line, keeps the terminal
  link on Linux and macOS and stores the queue file setting.
- A hooks module, `hooks/register.tsx`, that Claude Code loads. It registers
  `/later` and the tool `queue`, draws the pane, runs `scripts/later.sh` as a
  process (no shell, 10-second timeout; on Windows through Git for Windows'
  `bash.exe`) and makes the rewrite's model calls.
- The skill `laterbox:notes`, which reaches the queue through the tool
  `queue` alone, each call listing the queue, reading notes whole, parking a
  note or closing one or more notes; its declaration names that tool and
  nothing else, and it names no shell command.
- The terminal command, `scripts/later`, which runs `scripts/later.sh`.

What the hooks module does, call by call:

- **Hooks.** `session.start` registers `/later` and the tool `queue`, reads
  the variables below, and starts the timer that, while the pane is open,
  looks at the queue file every five seconds. `command.run` answers `/later`
  only: it parks a note, opens the pane or lists the queue, and when a
  `/later <note>` run finishes in an interactive session it asks for the
  first output line to be shown on the notification bar (`ui.toast`), best
  effort, as a line that carries no plugin name. `tool.call` answers the
  tool `queue` only. `ui.render`, `ui.focus` and `ui.close` draw and drive
  its own pane only. `session.end` acts on one reason alone, `unload` (the
  plugin was turned off or uninstalled while the session goes on): it runs
  the engine's `unlink`, described under [Uninstall](#uninstall).
- **The one program it starts** (`process.run`): the plugin's own engine,
  `scripts/later.sh` in the plugin's install folder, whose path is built
  from that folder when it runs. On Linux and macOS it starts the script
  directly; on Windows it starts Git for Windows' `bash.exe`, the one the
  search below finds, with the script's path as its first argument. The
  arguments are one subcommand (`add`, `list`, `rows`, `done`, `drop` or
  `unlink`) and, for `done` and `drop`, either `--if` and the note's number, when the
  pane closes one note, or `--if-each` alone, when the tool closes one or
  more. The text of a note to park, the text the pane's `done` or `drop`
  checks its note against, and the number and text of every note the
  tool's `done` or `drop` closes reach the engine on standard input, not in
  the command, on every platform: Git for Windows rewrites the command line
  a Windows program hands to bash (a word that starts with `@` is replaced
  by the contents of the file it names, a word with `*` or `?` is
  expanded), and standard input passes the text unchanged. The environment
  variable `CLAUDE_PLUGIN_OPTION_FILE` carries the queue file setting, and
  `LATER_INPUT=stdin` tells the engine to read the texts, and the tool's
  numbers, from standard input. An `add` run also gets
  `LATER_SESSION_DIR`, the folder of the session's project as Claude Code
  names it for a command hook (`process.hookEnv`, of which the plugin reads
  `CLAUDE_PROJECT_DIR` and `CLAUDE_PLUGIN_DATA` alone), so the engine can
  say when a note went to another queue. The `unlink` run gets
  `CLAUDE_PLUGIN_DATA`, the plugin's data folder as read at the session's
  start, and nothing else, with a one-second timeout; it is not started on
  Windows. The engine runs in the session's working directory and finds
  the queue from there. Nothing else is run.
- **What it reads.** The conversation's newest messages
  (`session.messages`), only to build the rewrite's excerpt for the model
  call below; and its own pane state (the queue as listed, the selected
  note), only to draw the pane. Neither reaches the engine, which gets the
  note text alone, and neither leaves the machine except through the
  rewrite's model call described under [What it sends](#what-it-sends).
- **The variables it reads** (`env.get`), once per session at its start, on
  every platform: `OS`, `SHELL`, `CLAUDE_CODE_GIT_BASH_PATH`,
  `ProgramFiles`, `ProgramW6432`, `ProgramFiles(x86)`, `LOCALAPPDATA` and
  `PATH`. `OS` tells whether the host is Windows (`Windows_NT`); elsewhere
  the other seven are not used. On Windows they locate Git for Windows'
  `bash.exe` without starting a process. The search takes the first of
  these that exists: the file `SHELL` names (Claude Code on Windows sets it
  to the Git Bash it runs its hooks with), the file
  `CLAUDE_CODE_GIT_BASH_PATH` names (Claude Code's own setting for that
  bash), `Git\bin\bash.exe` under `ProgramFiles`, `ProgramW6432` and
  `ProgramFiles(x86)` (Git for Windows installed for all users),
  `Programs\Git\bin\bash.exe` under `LOCALAPPDATA` (installed for one
  user), and, for each folder on `PATH` that holds `git.exe`,
  `bin\bash.exe` in that folder's parent. For every file named here,
  `git.exe` included, the module only asks whether it exists; it opens none
  of them. A bash candidate counts only when it is a full path (a drive
  letter, a colon and a slash, or a network path that starts with two
  slashes and a server name), its file name is `bash.exe`, `sh.exe`, `bash`
  or `sh`, and it is not under `System32`, `SysWOW64` or `WindowsApps`,
  which hold WSL's `bash.exe`. Because only a full path counts, none is
  read against the opened project. A variable the module cannot read counts
  as unset. When the search finds no bash, a line at session start says to
  install Git for Windows, and `/later`, the pane and the tool give the
  same reason.
- **The queue file's timestamp and size.** While the pane is open, every
  five seconds: the session's working directory (`session.cwd`), and
  whether the queue file exists, with its modification time and size
  (`fs.exists`, `fs.stat`), never its content. The file is the one the
  engine named in its last listing. The pane runs the engine's `rows` again
  when the folder or the file changed, after its own changes, and at least
  once a minute; none of the looks starts a process. A look the file layer
  refuses (a network location, an access refusal), or one that does not
  answer within two seconds, counts as unseen, and the pane then reads the
  queue on every tick; while a look still waits for its answer, no other
  look starts. Before `w`, `d` or `x` the pane compares the working
  directory with the one its list came from, and when they differ it lists
  the queue again instead of acting.
- **The tool it registers** (`tool.register`): `queue`, shown in Claude
  Code as `mcp__laterbox__queue` and offered to the model in every session
  that does not deny it (below).
  Each call runs the same engine as `/later`, as above, in one of five
  ways. `list` reads the open notes with `rows` and returns one line per
  note: its number, an id in square brackets, its text and its age; a text
  over 100 characters is cut to its first 97 and `...`. `show` reads them
  the same way and returns the notes named by id whole. `add` parks one
  note, sent on standard input, and refuses a note over 2,000 characters.
  `done` marks notes done and `drop` drops them, one or more per call, each
  named by its id. An id is 8 hexadecimal characters that the module
  computes from the note's text and its place among open notes with the
  same text; nothing about it is stored in the queue file. Before a close
  the module reads the queue again, finds each id's note, and hands the
  engine each note's number and whole text on standard input
  (`--if-each`); the engine compares every text byte for byte while it
  holds the queue's lock, and closes all of them or none. So the engine
  never closes a note whose text it did not compare. What the id adds is
  weaker than that comparison: when a note was edited or closed after the
  model listed it, the call is refused unless another open note happens to
  have the same id, about 1 chance in 4.3 billion for each open note. A
  miscopied id is refused on the same odds. A hand edit in an editor takes
  no lock, as in every earlier version. A
  call with another action, an empty note, or a `show`, `done` or `drop`
  without valid ids is refused with a one-line reason starting `later:`,
  and nothing runs. For a `show`, `done` or `drop` the reason names the
  `ids` field and shows a whole call, because the description is not
  always the current one: Claude Code sends a conversation the tool
  description that conversation first sent, after a resume too, until the
  conversation is compacted. A conversation begun before an update that
  changed the tool's input (0.4.0 did) therefore still reads the old
  description, and learns the new form from that refusal; by Claude
  Code's rule, `/compact` brings it the current description. The module
  serves the tool itself: its `tool.call`
  hook answers each call with a result built from the engine's output, or
  with a refusal, before Claude Code's permission step, so the tool shows no
  permission dialog and needs no allow rule. A deny rule for
  `mcp__laterbox__queue` is the way to block the tool, for example
  `{"permissions": {"deny": ["mcp__laterbox__queue"]}}` in a Claude Code
  settings file: Claude Code then withholds the tool from the session, so
  the model is never offered it and no call reaches the module, and the
  skill tells you the tool is not available instead of reaching the queue
  another way. The other way, which also turns off `/later`, the pane and
  the session-start line, is to disable the plugin (`/plugin`, or
  `claude plugin disable laterbox@akalongman`) or uninstall it (see
  [Uninstall](#uninstall)). Of your files, the tool touches only the
  project's queue file, the one `/later` uses (the engine also keeps its
  lock and stored setting, as [What it writes](#what-it-writes) says): it
  takes no path and runs no command but the engine.
- **The prompt draft.** `w` (or Enter on a row) puts the note's text at the
  end of the prompt draft; nothing is sent.

The engine runs git only to find the project root (`git rev-parse`), and
otherwise standard tools such as `date`, `awk`, `sed`, `sort` and `find`.
`later all` reads every file named like the queue under your home folder, up
to six levels deep, skipping `node_modules`, `vendor`, `.git` and
`.worktrees`.

### What it sends

The rewrite is the only model call the plugin makes itself. Only
`/later <note>` and the pane's `a` start it, as the setting
`laterbox.rewrite` says:

- `haiku` (default): the typed note and an excerpt of the conversation go to
  a small model. The excerpt is the newest messages that carry text, at most
  12, each cut to 300 characters, at most 4,000 characters in all. It costs a
  few thousand tokens and one to three seconds per note.
- `fork`: the session's own model reads the typed note after the
  conversation as the session last sent it to the model, which after a
  compaction is its summary. It costs roughly the conversation's size in
  cache-read tokens (about 200,000 on a long session) and 4 to 20 seconds per
  note. At 40 seconds the request is cut. Whenever this call gives no usable
  answer, the note and the excerpt go to the small model as under `haiku`.
- `off`: nothing is sent; the typed text is stored unchanged.

Both model calls go through Claude Code's own model access. Beyond them,
what the plugin adds to the conversation goes to the model with the rest of
the session: the output row of `/later` with its hidden note, the tool
`queue`'s description, which Claude Code offers to the model in every
session that does not deny it, and the tool's results. The plugin opens no
network connection of its own; the engine and the terminal command make no
network access.

### What it writes

- **The queue file**, `LATER.local.md` or the name `laterbox.file` gives, at
  the project root (the main checkout for a worktree). The first note creates
  it with the heading `` # Parked notes (`/later`) ``. Closing a note rewrites
  it through a temporary file beside it, `.later-queue.XXXXXX`, renamed over
  it; every line the rewrite does not change stays byte for byte as it was.
- **The data folder**, `~/.claude/plugins/data/laterbox-<marketplace>` (its
  base follows `CLAUDE_CONFIG_DIR` when set; an install from another
  marketplace gets a folder named after that marketplace). It holds
  `bin/later`, a link to `scripts/later` of the installed version, and
  `terminal-state`, the last link and `PATH` conditions the hook saw. The
  plugin writes there on Linux and macOS only.
- **The link `~/.local/bin/later`**, to `bin/later` in the data folder, made
  at a terminal session start on Linux and macOS, creating `~/.local/bin`
  when it is missing. It lives outside the plugin folder. The hook never replaces a file it did not make, and setting
  `laterbox.terminal` to `off` removes the link at the next session start.
  An uninstall that an open session notices removes it too (see
  [Uninstall](#uninstall)).
- **The state folder `~/.cache/later/`** (`$XDG_CACHE_HOME/later/` when that
  is set). Per queue, under a SHA-1 of the queue's path: when the
  session-start line last showed it and last listed the oldest notes, and the
  lock its writers take turns through.
- **The stored setting `~/.local/state/later/queue-file`**
  (`$XDG_STATE_HOME/later/` when that is set): a copy of `laterbox.file`, for
  the terminal command, which cannot read Claude Code's settings.

The plugin writes no git ignore file, git configuration, shell startup file
or `PATH`.

## Git and the queue file

A new queue file is untracked, and the plugin never adds it to an ignore
file. Choose one of these per project (with another `laterbox.file` name, use
that name):

- Keep it out of the repository for everyone: add `LATER.local.md` to the
  repository's `.gitignore`.
- Keep it out for you alone, with no change to the repository's files: add
  it to the clone's `.git/info/exclude`, or once for every repository to a
  global excludes file (`~/.config/git/ignore` unless `core.excludesFile`
  names another).
- Share it: commit it. Two people who park notes on separate branches then
  get a merge conflict at the end of the file, because each branch appends
  its notes there; resolve it by keeping both sets of lines.

## Settings

The settings appear in `/config` as `laterbox.<key>`.

| Setting | Values | Default | What it does |
|---|---|---|---|
| `laterbox.rewrite` | `haiku`, `fork`, `off` | `haiku` | How `/later` and the pane clean a note before storing it; see [What it sends](#what-it-sends) |
| `laterbox.terminal` | `link`, `off` | `link` | `link` keeps `~/.local/bin/later` at each terminal session start on Linux and macOS; `off` removes the link the plugin made at the next session start and adds none |
| `laterbox.file` | a file name | `LATER.local.md` | The queue file's name at every project's root |

Pick a `laterbox.file` name that no other tool or person uses: the engine
appends to and rewrites whatever file has that name, and reads any checkbox
in it as a parked note. The name must be one plain file name: not empty, not
`.` or `..`, with no `/`, `\`, `*`, `?`, `[` or control character, at most
255 bytes. An unusable value is never used or stored: the last usable value
(the stored copy, below) or the default is used instead, and the
session-start message says so at every session start until it is fixed.

The setting is one value for every project, and one value per person. The
terminal command reads the stored copy, which every session start and every
run from `/later`, the pane or the skill's tool refresh. If you use more than
one Claude Code configuration folder, give every one the same value: the
terminal follows whichever ran last. Clearing the setting returns every entry
point to `LATER.local.md` at the next session start.

Changing the name moves nothing. Queues under the old name stay where they
are, and no entry point lists them any more, `later all` included. To carry a
queue over, rename it by hand at each project root, old name first; for
example, when the old name was the one below and the new one is the default:

```bash
mv NOTES.local.md LATER.local.md
```

`mv` replaces a file that already has the new name, so merge the two by hand
where both exist. A renamed queue counts as new to the session-start line:
its first session start shows its notes as new, once.

## Uninstall

```bash
claude plugin uninstall laterbox@akalongman
```

A team install comes out the way it went in: run
`claude plugin uninstall laterbox@akalongman --scope project` inside the
repository and commit the `.claude/settings.json` it changes.

Uninstalling deletes the plugin's data folder, which leaves the link
`~/.local/bin/later` leading nowhere. An open session that takes the
uninstall in removes that link and says so: the session whose `/plugin`
screen made the uninstall does it at once, another open session when it
next reloads its plugins (`/reload-plugins`). The plugin's last act there
is to run the engine's `unlink`, which removes the link only when the
plugin made it and it leads nowhere. A plugin that is only turned off keeps
its link, and the terminal command keeps working.

What stays behind:

- `~/.local/bin/later`, in two cases; `rm ~/.local/bin/later` removes it.
  After an uninstall that keeps the plugin's data (`--keep-data`, or
  "uninstall and keep its data" on the `/plugin` screen), the link still
  leads to the copy of the plugin that Claude Code leaves on disk, and
  `later` may go on working until that copy is cleaned up. When no open
  session took the uninstall in, as after one typed in a terminal, it is a
  dangling link that shells skip ("command not found"). To leave no link
  either way, set `laterbox.terminal` to `off` and start a terminal session
  before uninstalling.
- The state folders:
  `rm -rf "${XDG_CACHE_HOME:-$HOME/.cache}/later" "${XDG_STATE_HOME:-$HOME/.local/state}/later"`
  removes them.
- The queue files in your projects, which are yours to keep or delete.

## Develop

Test the working copy in one session without installing it:

```bash
claude --plugin-dir .
```

Check before pushing:

```bash
claude plugin validate . --strict
claude plugin test .
bash tests/later.test.sh
shellcheck scripts/later scripts/later.sh tests/*.sh
```

The suite's helpers build and read the hook's JSON with `jq`, so the suite
needs `jq` on `PATH` (the engine itself does not, and the suite proves it).
The suite says which helper program it lacks before it stops, and prints a
reason for every case it skips on the platform it runs on. To run it with the
engine limited to the system folders, as CI does on macOS:

```bash
LATER_TEST_ENGINE_PATH=/usr/bin:/bin:/usr/sbin:/sbin bash tests/later.test.sh
```

Once a session has loaded the plugin from this folder, which writes the
declarations it needs to `.claude-plugin/types/`, the command
`npx -y -p typescript@7.0.2 tsc -p . --noEmit` type-checks the module.

CI (`.github/workflows/test.yml`) runs on every push and pull request to
`main`. On Linux it installs Claude Code 2.1.339 and runs validate, the
module tests, the engine suite and shellcheck, and a second Linux job runs
validate and the module tests on the newest Claude Code build (npm's `next`
tag); on macOS and on Windows under Git Bash it runs the engine suite.

A change reaches installed copies only when `version` in
`.claude-plugin/plugin.json` changes, so a release bumps it.

The repository's description and topics on GitHub are kept in
`.github/repository.json`; `.github/apply-repo-settings.sh` applies them
(it needs `gh` with administration rights on the repository, and `jq`).

## License

MIT; see `LICENSE`.
