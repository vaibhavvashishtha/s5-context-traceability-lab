# s5-context-traceability-lab

Lab repo for Session 5, "Context Engineering & Traceability" (Studio S2).

## The case

Kavach General Insurance's internal audit asks which requirement each of the last 30 changes to its claims
service satisfies. Last quarter that took 4 days; no requirement is linked to a test. You build a context pack,
backfill the links, find the requirements nobody tests, close them, and make the matrix a command.

```mermaid
flowchart LR
  subgraph Partners
    SN[ShopNest]
    QB[QuickBasket]
    CC[CartCo]
    BZ[Bazaarly]
    MM[MetroMart]
    GG[GiftGrid]
  end
  SN & QB & CC & BZ & MM & GG --> API[Kartly order API]
  API --> SH[Shipments]
  API --> BP[Bank payments<br/>Priya's team] --> CAP[Captures]
```

Start with [`LAB-S4.md`](LAB-S4.md). Instructors: [`docs/s4/instructor/demo-guide.md`](docs/s4/instructor/demo-guide.md).

| Command | What it does |
| --- | --- |
| `npm run check` | tests and typecheck |
| `npm run contract-check` | static checks on `contracts/orders.v2.yaml` |
| `npm run collection` | sends `requests/*.json` and checks each reply against the v2 contract |
| `npm run replay -- incident` | replays QB-88412: `✗ DOUBLE SHIPMENT` or `✓ NO DOUBLE SHIPMENT` |
| `npm run evidence` | the ship gate: all of the above plus the ADR, then `READY TO SHIP` |
| `npm run task -- T-202` | sets the task; Session 4 cards are measured from the commit where you set them |
| `npm run scope` | checks your changes against the current task's scope and limits |
| `npm run context -- T-202` | how much of the model's context the task needs |

Session 4 branches: `s4/demo-0-start` … `s4/demo-4-adr` (the demo, on cancel), `s4/sample-ai-draft` (a flawed draft
to review) and `s4/solution` (the finished lab). The tag `session3` marks the repo as it was for Session 3.

## Session 5 · Context Engineering & Traceability

Kavach General Insurance's internal audit asks which requirement each of the last 30 changes to its claims
service satisfies. Last quarter that took 4 days; no requirement is linked to a test. You build a context pack,
backfill the links, find the requirements nobody tests, close them, and make the matrix a command.

```mermaid
flowchart LR
  REG[Register<br/>docs/s5/requirements.yaml] --> TR[npm run trace]
  T[Test names<br/>REQ-… in the title] --> TR
  C[Commit trailers<br/>Refs: REQ-…] --> TR
  L[Backfill<br/>trace/links.yaml] --> TR
  TR --> M[docs/s5/matrix.md]
  TR --> G[--check: the gate]
```

Start with [`LAB-S5.md`](LAB-S5.md). Instructors: [`docs/s5/instructor/demo-guide.md`](docs/s5/instructor/demo-guide.md).

| Command | What it does |
| --- | --- |
| `npm run trace` | generates `docs/s5/matrix.md` from the links |
| `npm run trace -- --check` | verifies every link: ids exist, tests exist and pass, every change linked, every requirement tested |
| `npm run trace -- --gaps` | requirements with no passing test |
| `npm run trace -- --why <sha>` | the auditor's question for one change |
| `npm run trace -- --check --module claims` | the same, for one module |

Branches: `s5/demo-0-start` … `s5/demo-3-green` (the demo, on claims), `s5/sample-ai-draft` (a flawed
backfill to review) and `s5/solution` (the finished lab).

## Quick start

```bash
# web desktop: Applications → Terminal Emulator
git clone https://github.com/vaibhavvashishtha/s5-context-traceability-lab.git
cd s5-context-traceability-lab
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
npm ci
npm run pin-sonnet     # the lab key only allows Sonnet
npm run doctor         # ends with ALL GOOD
claude                 # then /status, then /exit
```

Details and fixes: [docs/setup.md](docs/setup.md).

## What's where

| Path | What |
| --- | --- |
| `src/claims/`, `src/endorsements/`, `src/notifications/` | Kavach's claims service |
| `tests/s5/` | the service's tests (none of them names a requirement yet) |
| `docs/s5/`, `trace/` | the case, the audit request, the register, the backfill links, the generated matrix |
| `tasks/` | task cards T-300 to T-304 |
| `scripts/` | `task`, `scope`, `context`, `doctor`, `pin-sonnet`, `trace` |
| `.claude/` | settings, the task-scope hook, the implementer subagent |
| `.githooks/` | the commit-msg hook that asks for a `Refs:` trailer |

| Command | What it does |
| --- | --- |
| `npm run task -- T-302` | sets the task; the hook then blocks edits outside its scope |
| `npm run scope` | checks the change against the card: scope, at most 3 production files, the line limit |
| `npm run context -- T-302` | estimates how much context the task needs |
| `npm test` | runs the tests |
