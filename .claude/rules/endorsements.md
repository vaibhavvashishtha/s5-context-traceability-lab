---
paths:
  - "src/endorsements/**"
  - "tests/s5/endorsements.test.ts"
---

# Endorsements module (src/endorsements)

- Implements REQ-END-002, 005, 009, 011, 014, 017, 020.
- Money is integer paise; round premiums with `Math.round` once, at the end.
- Days left on a policy count both ends (2 Jul to 31 Dec = 183 days). Use `proRataPaise`.
- The ₹100 admin fee applies to every endorsement except an address change.
- "50% or more" means `>=`. An open claim blocks every endorsement except an address change.
