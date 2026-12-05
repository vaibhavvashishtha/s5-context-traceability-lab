# Session 5 case · The audit nobody could answer

**Kavach General Insurance** (a fictional insurer for this course) underwrites the loan-protection cover sold
with Priya's bank's loans. Its claims service has three modules: `src/claims`, `src/endorsements` and
`src/notifications`.

## The request

Internal Audit asked, mid-release and with two days' notice, which requirement each of the last **30 changes**
to the claims service satisfies, as part of a routine quarterly audit. The request is in
[`audit-request.md`](audit-request.md).

## Why it's hard

- The only answer today is to search commit history, pull-request descriptions and chat threads across three
  tools. Last quarter that took **4 days** and pulled two senior engineers off sprint work.
- **0** of the team's roughly **80** tracked requirements are linked to a test. Nobody can say which have no test
  at all, so some may be unverified in production.
- Every task given to an assistant starts from a blank prompt, re-explaining the same architecture and conventions.

## What good looks like

1. A traceability matrix that answers "which requirement does this change satisfy?" straight from the
   repository in **under an hour**.
2. A reusable context pack that cuts setup time on every later delegated task.
3. The requirements with no test found and closed before the matrix is accepted.
4. A documented rule that keeps the matrix current.

The register extract for this service, 24 of the ~80 requirements, is in [`requirements.yaml`](requirements.yaml).
