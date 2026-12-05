// npm run trace: builds the traceability matrix (docs/s5/matrix.md) from links that live with each artifact.
//
//   npm run trace                 write docs/s5/matrix.md and print a summary
//   npm run trace -- --check      verify every link (exit 1 on any ✗): the evidence gate
//   npm run trace -- --gaps       list requirements with no passing test
//   npm run trace -- --why <sha>  answer the auditor's question for one change
//   add --module claims (or endorsements, notifications) to --check or --gaps to look at one module only
//
// Where links come from (never from the matrix itself, which is generated):
//   1. Test names that carry an id, e.g. it('[REQ-CLM-031] holds a large claim on day 30', …)
//   2. Commit trailers, e.g. a commit message ending with "Refs: REQ-CLM-031, REQ-NTF-053"
//   3. trace/links.yaml: the reviewed backfill for history and tests written before 1 and 2 existed
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { root } from './cards.js';

interface Requirement { id: string; module: string; title: string; criteria: string[] }
interface Change { sha: string; date: string; author: string; subject: string; files: string[]; reqs: string[]; none?: string; source: string[] }
interface TestResult { id: string; status: string }

const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const ID = /REQ-[A-Z]{3}-\d{3}/g;
const args = process.argv.slice(2);
const modArg = args.includes('--module') ? args[args.indexOf('--module') + 1] : undefined;
const mode = args.includes('--check') ? 'check' : args.includes('--gaps') ? 'gaps' : args.includes('--why') ? 'why' : 'build';

// ---------- the register ----------
const reqs: Requirement[] = parse(readFileSync(join(root, 'docs/s5/requirements.yaml'), 'utf8'));
const byId = new Map(reqs.map((r) => [r.id, r]));

// ---------- the backfill ----------
const linksFile = join(root, 'trace/links.yaml');
const links = (existsSync(linksFile) ? parse(readFileSync(linksFile, 'utf8')) : null) ?? {};
const testLinks: Record<string, string[]> = links.tests ?? {};
const commitLinks: Record<string, string | string[]> = links.commits ?? {};

// ---------- the tests, run for real ----------
function runTests(): TestResult[] {
  const out = join(mkdtempSync(join(tmpdir(), 'trace-')), 'vitest.json');
  try {
    execFileSync('npx', ['vitest', 'run', 'tests/s5', '--reporter=json', `--outputFile=${out}`], { cwd: root, stdio: 'ignore' });
  } catch { /* failing tests still write the report */ }
  if (!existsSync(out)) { console.error('✗ Could not run the tests (npx vitest). Run npm test to see why.'); process.exit(1); }
  const report = JSON.parse(readFileSync(out, 'utf8'));
  return report.testResults.flatMap((file: { name: string; assertionResults: { ancestorTitles: string[]; title: string; status: string }[] }) =>
    file.assertionResults.map((t) => ({
      id: [relative(root, file.name).split('\\').join('/'), ...t.ancestorTitles, t.title].join(' > '),
      status: t.status,
    })));
}

// ---------- the audited changes ----------
function auditedChanges(): Change[] {
  const request = readFileSync(join(root, 'docs/s5/audit-request.md'), 'utf8');
  const shas = [...request.matchAll(/^\|\s*\d+\s*\|\s*`([0-9a-f]{7,40})`/gm)].map((m) => m[1]!);
  return shas.map((short) => {
    const [sha = '', date = '', author = '', subject = '', trailers = ''] =
      git('show', '-s', '--date=short', '--format=%H%x00%ad%x00%an%x00%s%x00%(trailers:key=Refs,valueonly,separator=%x2C)', short).split('\0');
    const files = git('show', '--name-only', '--format=', short).split('\n').filter(Boolean);
    const fromTrailer = trailers.match(ID) ?? [];
    const key = Object.keys(commitLinks).find((k) => sha.startsWith(k) || k.startsWith(short));
    const linked = key ? commitLinks[key] : undefined;
    const fromBackfill = Array.isArray(linked) ? linked : typeof linked === 'string' ? (linked.match(ID) ?? []) : [];
    const none = typeof linked === 'string' && /^none\b/i.test(linked) ? linked : undefined;
    const source = [fromTrailer.length ? 'trailer' : '', fromBackfill.length || none ? 'links.yaml' : ''].filter(Boolean);
    return { sha: sha.slice(0, 7), date, author, subject, files, reqs: [...new Set([...fromTrailer, ...fromBackfill])], none, source };
  });
}

const tests = runTests();
const testById = new Map(tests.map((t) => [t.id, t]));
const changes = auditedChanges();

// requirement -> test ids (from tags in names, then from the backfill)
const reqTests = new Map<string, string[]>(reqs.map((r) => [r.id, []]));
const unknownIds: string[] = [];
for (const t of tests) for (const id of t.id.match(ID) ?? []) {
  if (!byId.has(id)) unknownIds.push(`${id} (named in test "${t.id}")`);
  else reqTests.get(id)!.push(t.id);
}
for (const [id, list] of Object.entries(testLinks)) {
  if (!byId.has(id)) { unknownIds.push(`${id} (trace/links.yaml tests)`); continue; }
  for (const t of list ?? []) if (!reqTests.get(id)!.includes(t)) reqTests.get(id)!.push(t);
}
const reqChanges = new Map<string, string[]>(reqs.map((r) => [r.id, []]));
for (const c of changes) for (const id of c.reqs) {
  if (!byId.has(id)) unknownIds.push(`${id} (change ${c.sha})`);
  else reqChanges.get(id)!.push(c.sha);
}
const passing = (id: string) => reqTests.get(id)!.filter((t) => testById.get(t)?.status === 'passed');
const scopeMod = modArg ? `src/${modArg.replace(/^src\//, '')}` : undefined;
const inScope = (id: string) => !scopeMod || byId.get(id)?.module === scopeMod;
const scopedReqs = reqs.filter((r) => inScope(r.id));
const scopedChanges = changes.filter((c) => !scopeMod || c.files.some((f) => f.startsWith(scopeMod + '/')));
if (scopeMod && !scopedReqs.length) { console.error(`✗ No requirements live in ${scopeMod}. Try claims, endorsements or notifications.`); process.exit(1); }
if (scopeMod) console.log(`Module: ${scopeMod} only (${scopedReqs.length} requirements, ${scopedChanges.length} changes)\n`);
const gaps = scopedReqs.filter((r) => passing(r.id).length === 0);

// ---------- modes ----------
if (mode === 'why') {
  const target = args[args.indexOf('--why') + 1] ?? '';
  const c = changes.find((x) => target && (x.sha.startsWith(target) || target.startsWith(x.sha)));
  if (!c) { console.error(`✗ ${target || '(no sha)'} is not one of the audited changes in docs/s5/audit-request.md`); process.exit(1); }
  console.log(`${c.sha} · ${c.date} · ${c.author} · "${c.subject}"`);
  console.log(`Files: ${c.files.join(', ')}\n`);
  if (c.none) console.log(`No requirement: ${c.none}`);
  if (!c.reqs.length && !c.none) console.log('✗ Not linked to any requirement yet.');
  for (const id of c.reqs) {
    const r = byId.get(id);
    if (!r) { console.log(`✗ ${id}: not in the register`); continue; }
    console.log(`${id} · ${r.title}`);
    for (const t of reqTests.get(id)!) console.log(`   ${testById.get(t)?.status === 'passed' ? '✓' : '✗'} ${t}`);
    if (!reqTests.get(id)!.length) console.log('   ✗ no test');
  }
  process.exit(0);
}

if (mode === 'gaps') {
  console.log(`Requirements with no passing test: ${gaps.length} of ${scopedReqs.length}\n`);
  for (const r of gaps) console.log(`  ${r.id} · ${r.title}`);
  process.exit(gaps.length ? 1 : 0);
}

if (mode === 'check') {
  const problems: string[] = [];
  const rule = (ok: boolean, text: string, detail: string[]) => {
    console.log(`${ok ? '✓' : '✗'} ${text}`);
    if (!ok) { for (const d of detail) console.log(`    ${d}`); problems.push(text); }
  };
  rule(unknownIds.length === 0, 'every linked id is in the register', unknownIds);
  const missing = [...reqTests].filter(([id]) => inScope(id)).flatMap(([id, ts]) => ts.filter((t) => !testById.has(t)).map((t) => `${id} → "${t}" (no such test)`));
  rule(missing.length === 0, 'every linked test exists', missing);
  const failing = [...reqTests].filter(([id]) => inScope(id)).flatMap(([id, ts]) => ts.filter((t) => testById.get(t)?.status === 'failed').map((t) => `${id} → "${t}" (fails)`));
  rule(failing.length === 0, 'every linked test passes', failing);
  const unlinked = scopedChanges.filter((c) => !c.reqs.length && !c.none).map((c) => `${c.sha} "${c.subject}"`);
  rule(unlinked.length === 0, `every audited change names a requirement, or says why none (${scopedChanges.length - unlinked.length}/${scopedChanges.length})`, unlinked);
  const offModule = scopedChanges.flatMap((c) => c.reqs.filter((id) => byId.has(id) && !c.files.some((f) => f.startsWith(byId.get(id)!.module + '/')))
    .map((id) => `${c.sha} "${c.subject}" changes ${[...new Set(c.files.map((f) => f.split('/').slice(0, 2).join('/')))].join(', ')}, but ${id} lives in ${byId.get(id)!.module}`));
  rule(offModule.length === 0, 'every change touches the module its requirement lives in', offModule);
  rule(gaps.length === 0, `every requirement has at least one passing test (${scopedReqs.length - gaps.length}/${scopedReqs.length})`,
    gaps.map((r) => `${r.id} · ${r.title}`));
  console.log(problems.length ? `\n✗ TRACE CHECK FAILED: ${problems.length} problem(s)` : '\n✓ TRACE CHECK PASSED');
  process.exit(problems.length ? 1 : 0);
}

// build: write the matrix
const head = git('log', '-1', '--format=%h · %ad', '--date=short');
const cell = (xs: string[]) => xs.length ? xs.join('<br>') : '—';
const shortTest = (t: string) => t.replace(/^tests\/s5\//, '');
let md = `# Traceability matrix · Kavach claims service\n\n`;
md += `Generated by \`npm run trace\` at ${head}. Do not edit by hand: change the links (test names, commit trailers,\n`;
md += `trace/links.yaml) and run it again. \`npm run trace -- --check\` verifies every link.\n\n`;
md += `**${reqs.length - gaps.length} of ${reqs.length}** requirements have a passing test · `;
md += `**${changes.filter((c) => c.reqs.length || c.none).length} of ${changes.length}** audited changes are linked\n\n`;
md += `## Requirements → tests → changes\n\n| Requirement | Title | Tests | Changes |\n| --- | --- | --- | --- |\n`;
for (const r of reqs) {
  const ts = reqTests.get(r.id)!.map((t) => `${testById.get(t)?.status === 'passed' ? '✓' : '✗'} ${shortTest(t)}`);
  md += `| ${r.id} | ${r.title} | ${cell(ts.length ? ts : ['**NO TEST**'])} | ${cell(reqChanges.get(r.id)!)} |\n`;
}
md += `\n## Audited changes → requirements\n\n| Change | Date | Author | Message | Requirements |\n| --- | --- | --- | --- | --- |\n`;
for (const c of changes) md += `| ${c.sha} | ${c.date} | ${c.author} | ${c.subject.replace(/\|/g, '/')} | ${c.reqs.join(', ') || c.none || '**UNLINKED**'} |\n`;
writeFileSync(join(root, 'docs/s5/matrix.md'), md);
console.log(`Wrote docs/s5/matrix.md`);
console.log(`  requirements with a passing test: ${reqs.length - gaps.length}/${reqs.length}`);
console.log(`  audited changes linked:           ${changes.filter((c) => c.reqs.length || c.none).length}/${changes.length}`);
console.log(`Next: npm run trace -- --check`);
