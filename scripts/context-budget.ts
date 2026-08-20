// npm run context -- T-101 (or -- all): estimates how much of the model's context a task needs.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fail, readCard, root } from './cards.js';

const arg = process.argv[2];
if (!arg) fail('Which task? Example: npm run context -- T-101 (or: npm run context -- all)');

const budgetFile = join(root, '.context-budget');
const budget = existsSync(budgetFile) ? Number(readFileSync(budgetFile, 'utf8').trim()) || 20_000 : 20_000;

function walk(dir: string): string[] {
  if (!existsSync(join(root, dir))) return [];
  return readdirSync(join(root, dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });
}

let files: string[];
if (arg === 'all') {
  files = ['src', 'tests', 'docs'].flatMap(walk);
  console.log('Every file in src/, tests/ and docs/\n');
} else {
  const card = readCard(arg);
  files = [...new Set([...card.reads, ...card.scope])];
  console.log(`${card.id} · ${card.title}: the files it reads and may change\n`);
}

const n = (x: number) => x.toLocaleString('en-US');
const width = Math.max(4, ...files.map((f) => f.length));
console.log(`${'file'.padEnd(width)}  ${'characters'.padStart(10)}  ${'~tokens'.padStart(8)}`);
let total = 0;
for (const file of files) {
  const chars = existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8').length : 0;
  const tokens = Math.round(chars / 4);
  total += tokens;
  console.log(`${file.padEnd(width)}  ${n(chars).padStart(10)}  ${n(tokens).padStart(8)}${chars ? '' : '  (not there yet)'}`);
}

const rounded = Math.round(total / 100) * 100;
const pct = Math.round((total / budget) * 100);
console.log(`\nTotal: ~${n(rounded)} of ${n(budget)} tokens (${pct}%) ${total <= budget ? '✓' : '✗'}`);
if (total > budget) console.log('✗ Too much for one task: split it, or give the agent less to read');

console.log(`
This is an estimate. In Claude Code, /context shows what's really loaded.
The model only knows what's in its context: CLAUDE.md, the rules and the files it reads.
It can't see your meetings, compliance's assumptions or production data.`);
