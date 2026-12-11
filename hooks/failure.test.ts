import { expect, test } from 'claude-code/testing';
import type { FailureKind, RunFailure } from './failure';
import { failureKindOf, failureReason } from './failure';

const GIT_BASH = 'C:\\Program Files\\Git\\bin\\bash.exe';

// How Claude Code rejects a run of each launcher that outlasted its time.
const STILL_RUNNING_DIRECT = 'laterbox: $.process.run(/plugin/scripts/later.sh) aborted: still running after 10000ms';
const STILL_RUNNING_BASH = 'laterbox: $.process.run(/c/x/bash.exe) aborted: still running after 10000ms';

// What Git's bash prints when the script it was given is not there.
const NO_SCRIPT = 'bash: /c/laterbox/scripts/later.sh: No such file or directory\n';

// The session's folder, as the checks after a rejected start read it.
const FOLDER = '/home/u/projects/org/app';

// A rejected start and what the checks after it found gone: nothing, the session's folder, the program the run
// started, or both.
function rejected(message: string, gone: 'nothing' | 'folder' | 'program' | 'both' = 'nothing'): RunFailure {
    return {
        kind: 'rejected',
        message,
        facts: {
            folder: FOLDER,
            isFolderGone: gone === 'folder' || gone === 'both',
            isProgramGone: gone === 'program' || gone === 'both',
        },
    };
}

function exited(exitCode: number, stderr: string): RunFailure {
    return { kind: 'exited', exitCode, stderr };
}

// One row per failure: what the run came to, how it was started, and the kind it is.
const KINDS: ReadonlyArray<readonly [string, RunFailure, 'direct' | 'bash', FailureKind]> = [
    ['spawn EACCES under direct', rejected('spawn EACCES'), 'direct', 'refused'],
    ['spawn EACCES under bash', rejected('spawn EACCES'), 'bash', 'refused'],
    ['spawn EPERM under bash', rejected('spawn EPERM'), 'bash', 'refused'],
    ["Windows' access is denied", rejected('Access is denied.'), 'bash', 'refused'],
    ['spawn EACCES in a folder that is gone', rejected('spawn EACCES', 'folder'), 'direct', 'refused'],
    ['a run that timed out under bash', rejected('process timed out after 10000 ms'), 'bash', 'timeout'],
    ['a run that timed out under direct', rejected('process timed out after 10000 ms'), 'direct', 'timeout'],
    ["Claude Code's timeout under direct", rejected(STILL_RUNNING_DIRECT), 'direct', 'timeout'],
    ["Claude Code's timeout under bash", rejected(STILL_RUNNING_BASH), 'bash', 'timeout'],
    ['spawn ENOENT under bash with the bash gone', rejected('spawn ENOENT', 'program'), 'bash', 'bash_gone'],
    ['spawn ENOENT under direct with the script gone', rejected('spawn ENOENT', 'program'), 'direct', 'script_missing'],
    ['spawn ENOENT under direct in a folder that is gone', rejected('spawn ENOENT', 'folder'), 'direct', 'folder_gone'],
    ['spawn ENOENT under bash in a folder that is gone', rejected('spawn ENOENT', 'folder'), 'bash', 'folder_gone'],
    ['spawn ENOENT with the folder and the script gone', rejected('spawn ENOENT', 'both'), 'direct', 'folder_gone'],
    ['spawn ENOENT under direct with nothing gone', rejected('spawn ENOENT'), 'direct', 'other'],
    ['spawn ENOENT under bash with nothing gone', rejected('spawn ENOENT'), 'bash', 'other'],
    ['exit 127', exited(127, NO_SCRIPT), 'bash', 'script_missing'],
    ['exit 1', exited(1, 'later: the queue is locked by another writer\n'), 'bash', 'engine'],
];
for (const [name, failure, launcher, kind] of KINDS) {
    test(`${name} is ${kind}`, async () => {
        expect(failureKindOf(failure, launcher)).toBe(kind);
    });
}

// One row per kind: the reason it gives for a run of Git's bash in FOLDER whose engine named a locked queue.
const REASONS: ReadonlyArray<readonly [FailureKind, string]> = [
    ['bash_gone', `the bash at ${GIT_BASH} is gone; restart Claude Code to search again`],
    ['script_missing', "laterbox's files are incomplete; reinstall the plugin"],
    [
        'folder_gone',
        "the session's folder /home/u/projects/org/app no longer exists; restart Claude Code in a folder that exists",
    ],
    ['refused', `the system refused to start ${GIT_BASH}; check its permissions or your security software`],
    ['timeout', 'the queue did not answer within 10 seconds; try again'],
    ['other', 'the queue engine could not run; start Claude Code with --debug for details'],
    ['engine', 'the queue is locked by another writer'],
];
for (const [kind, reason] of REASONS) {
    test(`the ${kind} reason`, async () => {
        const detail = { started: GIT_BASH, engineReason: 'the queue is locked by another writer', folder: FOLDER };
        expect(failureReason(kind, detail)).toBe(reason);
    });
}
