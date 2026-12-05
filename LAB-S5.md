# Session 5 · Context Engineering & Traceability studio (learner guide)

**The case: "The audit nobody could answer."** Kavach General Insurance's internal audit wants to know, by
Wednesday, which requirement each of the last **30 changes** to the claims service satisfies. Last quarter the
same question took **4 days** and two senior engineers. **0** requirements are linked to tests. You'll build a
reusable context pack, link every requirement to its tests and every change to its requirement, find the
requirements nobody tests, close them, and agree how the matrix stays current.

Read first: [`docs/s5/case.md`](docs/s5/case.md), [`docs/s5/audit-request.md`](docs/s5/audit-request.md) (the
30 changes) and [`docs/s5/requirements.yaml`](docs/s5/requirements.yaml) (the register: 24 requirements).

Guided lab 55 min · Independent build 40 min · then the evidence check in pairs.

**Done means:** `npm run trace -- --check` ends with `✓ TRACE CHECK PASSED`. Checkpoint: every requirement
links to at least one passing test.

---

## Setup check (5 min)

Session 5 has its own repo. Clone it on your lab VM (the same VM as before is fine):

```bash
git clone https://github.com/vaibhavvashishtha/s5-context-traceability-lab.git
cd s5-context-traceability-lab
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
npm ci
npm run pin-sonnet
npm run doctor
```

- [ ] `npm run doctor` ends with `ALL GOOD`.
- [ ] `claude`, then `/status` shows a Sonnet model, then `/exit`.
- [ ] See the auditor's problem for yourself:

```bash
npm run trace -- --check
```

Expected, at the end:

```
✗ every audited change names a requirement, or says why none (0/30)
✗ every requirement has at least one passing test (0/24)

✗ TRACE CHECK FAILED: 2 problem(s)
```

- [ ] Type **READY** in chat.

---

## Part 1 · Context pack (15 min)

- [ ] Make your own branch and set the first task:

```bash
git switch -c trace/q3-audit
npm run task -- T-300
claude
```

- [ ] Ask it:

```
Read tasks/T-300.md, docs/s5/case.md, docs/s5/requirements.yaml and the three modules under src/.
1. Add a section "Session 5 · Kavach claims service" to CLAUDE.md, under 20 lines: what the service is,
   where the register is, how links are written (a [REQ-…] id at the start of a test name; a
   "Refs: REQ-…" trailer on every commit), and "done = npm run trace -- --check passes".
2. Write .claude/rules/claims.md, endorsements.md and notifications.md. Each starts with paths: front
   matter for its own src/<module>/** and tests/s5/<module>.test.ts, then that module's conventions
   (money in paise, dates as strings, status names) and the requirement ids it implements.
Keep each rule under 25 lines.
```

- [ ] Read what it wrote. Delete anything you couldn't check in a diff ("write clean code").
- [ ] Check the pack loads only what it should: `/exit`, start `claude` again, ask
      `Read src/claims/claims.ts and summarise it in one line`, then run `/context`. The claims rule is listed
      under memory files; endorsements and notifications are not.
- [ ] `/exit`, then:

```bash
npm run scope               # IN SCOPE
git add -A && git commit -m "T-300: context pack" -m "Refs: none (context only)"
```

---

## Part 2 · Link (25 min)

- [ ] Set the task, start `claude`, and paste:

```bash
npm run task -- T-301
claude
```

```
Implement tasks/T-301.md. For each of the 30 changes in docs/s5/audit-request.md, read its diff
(git show <sha>) and decide which requirement in docs/s5/requirements.yaml it satisfies. For each
requirement, find the tests in tests/s5/ that check its criteria; copy each test name exactly as
"file > describe > test". Write trace/links.yaml. If a requirement has no test, leave it out and
tell me. Don't write or change any test.
```

- [ ] While it works, pick three changes with unhelpful messages (`KAV-455`, `fix rounding`, `ack text`) and
      decide for yourself which requirement each one serves. Compare when it's done.

---

## Part 3 · Check (15 min)

- [ ] `/exit`, then:

```bash
npm run trace -- --check
```

- [ ] Fix every `✗` in `trace/links.yaml` yourself, or ask `claude` to fix them **one at a time**, reading each
      diff first. Typical first-draft problems:
  - `✗ every linked test exists`: a test name that isn't real (often for a requirement that has no test at all).
  - `✗ every change touches the module its requirement lives in`: a guess from the commit message.
  - a refactor linked to a requirement it doesn't change. Use `"none: <why>"`.
- [ ] Stop when only one rule is still `✗`: `every requirement has at least one passing test (22/24)`.
- [ ] **If your draft is far off**, review a typical one instead:

```bash
git restore --source=origin/s5/sample-ai-draft -- trace/links.yaml
npm run trace -- --check
```

- [ ] Generate the matrix, then commit:

```bash
npm run trace
npm run scope               # IN SCOPE
git add -A && git commit -m "T-301: backfill links for the Q3 audit" -m "Refs: none (traceability links only)"
```

---

## Independent build (40 min)

1. - [ ] **Find the gaps:**

   ```bash
   npm run trace -- --gaps
   ```

   Expected: `REQ-CLM-031` and `REQ-NTF-058`.

2. - [ ] **Close REQ-CLM-031** (the demo showed this one):

   ```bash
   npm run task -- T-302
   claude
   ```
   ```
   Implement tasks/T-302.md. Write the test first, named "[REQ-CLM-031] …", from the requirement's
   criteria only. Run it and show me the result before you change any code.
   ```
   Then: `npm test`, `npm run trace`, `npm run scope`, and commit with `Refs: REQ-CLM-031`.

3. - [ ] **Close REQ-NTF-058** yourself, the same way, with `npm run task -- T-303`. Before you let it fix
         anything: which status fails, and which earlier change made it fail? (`npm run trace -- --why <sha>`
         and `git log -S REOPENED` help.)

4. - [ ] **Agree the rule** with `npm run task -- T-304`: write `docs/s5/keeping-current.md`, then turn the hook on
         and try it:

   ```bash
   git config core.hooksPath .githooks
   echo "// try" >> src/claims/claims.ts && git commit -am "try without refs"   # refused
   git checkout -- src/claims/claims.ts
   ```

5. - [ ] **The gate:**

   ```bash
   npm run trace -- --check    # ✓ TRACE CHECK PASSED
   npm run check               # tests and types
   ```

### Stretch: answer the auditor (fast pairs only)

Time yourself. For each change, give the requirement, its test and whether it passes:

```bash
npm run trace -- --why a8ad79e
npm run trace -- --why 40447f3
npm run trace -- --why 795df8b
```

Then open `docs/s5/matrix.md`. How long would all 30 take you now?

---

## Evidence check (pairs)

Swap screens with a partner and check each other's branch:

1. `npm run trace -- --check` passes.
2. Pick two lines in `trace/links.yaml` at random. Read the test. Does it really check the requirement's criteria,
   or does it just mention the same words?
3. `git log -3` shows `Refs:` trailers on the T-302 and T-303 commits.
4. `docs/s5/keeping-current.md` says who owns the register and where the check runs.

## Troubleshooting

| You see | Do this |
| --- | --- |
| `✗ every linked test exists` for a name that looks right | Copy the name from `npx vitest run tests/s5 --reporter=verbose`; the `₹` sign and quotes must match exactly. Quote a name with `:` in it |
| `Blocked by task boundary` | You're editing a file outside the current task. Check `npm run task -- T-30x` |
| `/context` lists all three rules | You asked about more than one module, or a rule has no `paths:` front matter |
| The hook doesn't fire | Run `git config core.hooksPath .githooks` in this clone |
| Fall behind on T-302 | `git restore --source='origin/s5/solution^{/^T-302:}' -- tests/s5/claims.test.ts src/claims/claims.ts` |
