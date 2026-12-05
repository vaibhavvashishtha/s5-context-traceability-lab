// Called by .githooks/commit-msg with the path of the commit message file.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const message = readFileSync(process.argv[2], 'utf8').replace(/^#.*$/gm, '');
const staged = execFileSync('git', ['diff', '--cached', '--name-only'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const service = staged.filter((f) => /^src\/(claims|endorsements|notifications)\//.test(f));
if (service.length === 0) process.exit(0);

const refs = message.match(/^Refs:\s*(.+)$/m)?.[1] ?? '';
if (/REQ-[A-Z]{3}-\d{3}/.test(refs) || /^none\b.{3,}/i.test(refs.trim())) process.exit(0);

console.error(`✗ This commit changes ${service.join(', ')} but doesn't say which requirement it serves.
  Add a trailer as the last line of the message, for example:

    Refs: REQ-CLM-031

  or, for a change that serves no requirement, say why:

    Refs: none (refactor, no behaviour change)
`);
process.exit(1);
