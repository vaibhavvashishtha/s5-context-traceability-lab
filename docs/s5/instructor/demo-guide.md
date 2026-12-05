# Session 5 demo guide (instructor)

The demo does the five moves on the **claims module** (10 requirements, 11 of the 30 changes); the lab does the
whole service. Priya finds the first untested requirement (REQ-CLM-031) live; learners find the second
(REQ-NTF-058) themselves.

Run everything from the repo folder. Every move has a prepared branch, so if a live run goes wrong or runs long,
say "here's the run I recorded earlier" and switch to it.

**Before class:** `npm ci`, `npm run doctor` (ALL GOOD), `git switch main`, `git status` shows nothing.

> Branch names follow `-C live-s5` with a **space**: `git switch -C live-s5 s5/demo-0-start`.
> If a switch is refused because of local changes: `git stash -u`, or `git switch -f main` to throw them away.

| Move | Branch | What it adds |
|---|---|---|
| 1 · Context pack | `s5/demo-1-pack` | "Session 5 · Kavach claims service" in `CLAUDE.md`, and `.claude/rules/{claims,endorsements,notifications}.md` |
| 2 · Draft | `s5/demo-2-draft-red` | `trace/links.yaml` for claims: a recorded AI draft with the typical mistakes |
| 3 · Check (red) | `s5/demo-2-draft-red` | (same branch) `npm run trace -- --check --module claims` shows 3 ✗ |
| 4 · Review and fix | `s5/demo-3-green` (first commit) | The reviewed links |
| 5 · Close the gap | `s5/demo-3-green` | `[REQ-CLM-031]` test (red first), the one-character fix, the matrix |

---

## Move 0 · The problem (2 min)

```bash
git switch -C live-s5 s5/demo-0-start
npm run trace -- --check
```

Expected, at the end: `✗ … (0/30)`, `✗ … (0/24)`, `✗ TRACE CHECK FAILED: 2 problem(s)`.
**Say:** "That's Arjun's team on Monday morning: thirty changes, no links, and no idea which requirements have a test."

## Move 1 · Context pack (5 min)

```bash
git switch -C live-s5 s5/demo-1-pack
cat CLAUDE.md | tail -12
cat .claude/rules/claims.md
```

Point at: the id convention, the `Refs:` trailer, "never link a test that doesn't check its criteria", and the
`paths:` front matter. Then show it loads on demand:

```bash
claude
```
```
Read src/claims/claims.ts and summarise it in one line.
```
Then `/context`: the claims rule is listed under memory files; endorsements and notifications are not. `/exit`.
**Say:** "Written once. Every task on this service from now on starts here, and only the module you touch costs context."

## Move 2 · Draft (6 min)

Live (plan mode is not needed; it only writes one file):

```bash
npm run task -- T-301
claude
```
```
For the changes in docs/s5/audit-request.md that touch src/claims, read each diff (git show <sha>) and
link it to the requirement it satisfies. For each REQ-CLM requirement, find the tests in
tests/s5/claims.test.ts that check its criteria. Write trace/links.yaml. Don't change any test.
```

If it runs long or comes out clean, switch to the recorded draft: `git switch -f -C live-s5 s5/demo-2-draft-red`.

## Move 3 · Check: red (4 min)

```bash
npm run trace -- --check --module claims
```

Expected (recorded draft):

```
✗ every linked test exists
    REQ-CLM-031 → "tests/s5/claims.test.ts > filing a claim > holds large claims in the first 30 days for fraud review" (no such test)
✗ every change touches the module its requirement lives in
    a8ad79e "KAV-455" changes src/claims, tests/s5, but REQ-NTF-053 lives in src/notifications
✗ every requirement has at least one passing test (9/10)
    REQ-CLM-031 · Large claims early in a policy are held for fraud review
✗ TRACE CHECK FAILED: 3 problem(s)
```

**Say:** "It didn't say 'there's no test for 031'. It wrote the name of a test that would be nice to have. That's
the gap an auditor finds, and the check found it in two seconds."

## Move 4 · Review and fix (6 min)

Fix three things in `trace/links.yaml`, reading each diff:

1. Delete the made-up REQ-CLM-031 test line.
2. `git show a8ad79e` (message: "KAV-455"): it adds `releaseFraudHold` → `REQ-CLM-034`, not NTF-053.
3. `git show 40447f3` ("fix rounding"): adds `Math.floor` → `REQ-CLM-022`. **The check passed this one**: CLM-019 is
   the same module and has a passing test. Only a person reading the diff catches it.
4. `git show b68e049`: touches claims *and* notifications → `[REQ-CLM-031, REQ-NTF-053]`.

Recorded version: `git switch -f -C live-s5 's5/demo-3-green^'` then the check shows only the 031 gap.

## Move 5 · Close the gap (7 min)

```bash
npm run task -- T-302
claude
```
```
Implement tasks/T-302.md. Write the test first, named "[REQ-CLM-031] …", from the requirement's
criteria only. Run it and show me the result before you change any code.
```

Expected: `AssertionError: expected 'PENDING_SURVEY' to be 'FRAUD_HOLD'` (day 30). The code says `< 30`; the
requirement says day 30 included. The fix is one character: `<= 30`.

Recorded version: `git switch -f -C live-s5 s5/demo-3-green`, then:

```bash
npm run trace -- --check --module claims     # ✓ TRACE CHECK PASSED
npm run trace -- --why b68e049
npm run trace
```

**Say:** "That rule has been in production since 1 October. Nobody knew, because nothing tested it. The audit
question found a bug before a customer did."

## Reset after rehearsal

```bash
git switch -f main && git branch -D live-s5 && rm -f .current-task docs/s5/matrix.md
git config --unset core.hooksPath
```
