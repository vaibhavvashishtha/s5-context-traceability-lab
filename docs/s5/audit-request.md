# Audit request · Q3 claims-service changes

**From:** Internal Audit, Kavach General Insurance
**To:** Arjun Rao, Engineering lead, Claims
**Sent:** Monday 7 December 2026 · **Due:** Wednesday 9 December 2026, 6 pm

As part of the routine quarterly audit, please confirm, for each of the 30 changes below, which approved
requirement it satisfies, and show the test that verifies that requirement. Requirement ids are in the
register, `docs/s5/requirements.yaml`. Where a change satisfies no requirement, say why.

| # | Commit | Date | Author | Message |
| --- | --- | --- | --- | --- |
| 1 | `b1fdcdb` | 2026-09-02 | Sneha Iyer | KAV-412 reject claims filed after 90 days |
| 2 | `457df55` | 2026-09-15 | Rahul Menon | dedupe repeat claims (see #claims-dev, 14 Sep) |
| 3 | `9d64b75` | 2026-09-18 | Sneha Iyer | apply deductible |
| 4 | `a7d5a49` | 2026-09-22 | Kiran Das | address change shouldn't charge the fee |
| 5 | `1777a01` | 2026-09-25 | Rahul Menon | KAV-430 surveyor step for large claims |
| 6 | `6988729` | 2026-09-29 | Kiran Das | KAV-433 nominee rules |
| 7 | `b68e049` | 2026-10-01 | Arjun Rao | hold big early claims + customer msg |
| 8 | `05f3e4a` | 2026-10-03 | Farah Khan | no sms at night |
| 9 | `40447f3` | 2026-10-06 | Sneha Iyer | fix rounding |
| 10 | `6531a43` | 2026-10-08 | Kiran Das | pro-rata premium on SI increase |
| 11 | `fef2071` | 2026-10-12 | Farah Khan | hindi templates live |
| 12 | `a8ad79e` | 2026-10-14 | Rahul Menon | KAV-455 |
| 13 | `d9b4bd6` | 2026-10-16 | Kiran Das | uw referral |
| 14 | `f07adee` | 2026-10-19 | Farah Khan | notify customers on status change |
| 15 | `6c03008` | 2026-10-21 | Sneha Iyer | bump survey threshold per Neha's mail |
| 16 | `2fbe215` | 2026-10-23 | Farah Khan | KAV-461 customers getting dupe sms |
| 17 | `297d75e` | 2026-10-26 | Kiran Das | block endorsements while claim open (Q2 audit point 7) |
| 18 | `1a3bbc3` | 2026-10-28 | Farah Khan | mask fix |
| 19 | `ca3b1e6` | 2026-10-30 | Farah Khan | qh boundary |
| 20 | `a934f6c` | 2026-11-02 | Rahul Menon | status machine: survey + hold paths |
| 21 | `14f2f71` | 2026-11-04 | Kiran Das | fix prorata off by one |
| 22 | `baa030b` | 2026-11-06 | Farah Khan | fallback lang (prod crash for ta) |
| 23 | `4322aef` | 2026-11-10 | Arjun Rao | KAV-480 allow reopening settled claims |
| 24 | `0803a70` | 2026-11-12 | Kiran Das | allow guardian for minor nominee |
| 25 | `0d71f9e` | 2026-11-16 | Farah Khan | ack text |
| 26 | `d7b5d3b` | 2026-11-18 | Rahul Menon | dedupe: include amount (two claims same day were merged) |
| 27 | `0cbffa9` | 2026-11-20 | Farah Khan | dedupe per channel |
| 28 | `e7adc3d` | 2026-11-23 | Kiran Das | uw: exactly 50% should refer |
| 29 | `795df8b` | 2026-11-25 | Kiran Das | tidy: extract proRataPaise |
| 30 | `b05e355` | 2026-11-27 | Farah Khan | status msg wording from CX team |

Last quarter this answer took four days and two senior engineers. This quarter we expect it from the repository.
