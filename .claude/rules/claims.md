---
paths:
  - "src/claims/**"
  - "tests/s5/claims.test.ts"
---

# Claims module (src/claims)

- Implements REQ-CLM-003, 007, 012, 015, 019, 022, 026, 031, 034, 040.
- Money is integer paise (`5_00_000_00` = ₹5 lakh). Dates are 'YYYY-MM-DD' strings; use `days(from, to)`.
- Thresholds come from the register, word for word: "above ₹2 lakh" means `>`, "day 30 included" means `<= 30`.
- Statuses are the `ClaimStatus` union. A new status needs a transition in `NEXT` and a notification
  (REQ-NTF-058): say so if your task doesn't cover it.
- FRAUD_HOLD is a human decision (REQ-CLM-034). Never add an automatic release.
- Tests call `resetClaimIds()` before each test; build claims with `claimFor(amount, incident, filed)`.
