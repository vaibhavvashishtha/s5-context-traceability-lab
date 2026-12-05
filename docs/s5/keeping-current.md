# Keeping the matrix current

Agreed by the claims team on 7 December 2026. The matrix is generated; these rules keep its inputs honest.

1. **Commits.** Every commit that changes `src/` ends with `Refs: REQ-…`, or `Refs: none (<why>)`.
   The `commit-msg` hook refuses one without it. Turn it on once per clone: `git config core.hooksPath .githooks`.
2. **Tests.** Every new test starts its name with the id it verifies: `[REQ-CLM-031] …`.
3. **Before merge.** `npm run trace -- --check` must pass. Run `npm run trace` and commit `docs/s5/matrix.md` with the change.
4. **The register.** Owned by Arjun Rao (engineering lead). New or changed requirements go in `docs/s5/requirements.yaml`
   in the same pull request as the code. Ids are never reused.
5. **Backfill.** `trace/links.yaml` covers history before 7 December 2026 only. Nothing new is added to it.
6. **Audit.** Next quarter's answer is `npm run trace -- --why <sha>` per change, and `docs/s5/matrix.md`.

Tried once (the hook, without a trailer):

```
✗ This commit changes src/claims/claims.ts but doesn't say which requirement it serves.
  Add a trailer as the last line of the message, for example:

    Refs: REQ-CLM-031
```
