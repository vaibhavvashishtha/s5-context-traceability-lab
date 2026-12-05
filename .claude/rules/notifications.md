---
paths:
  - "src/notifications/**"
  - "tests/s5/notifications.test.ts"
---

# Notifications module (src/notifications)

- Implements REQ-NTF-041, 044, 047, 050, 053, 058, 061.
- Times are IST wall-clock strings 'YYYY-MM-DDTHH:mm'. SMS quiet hours: 21:00 to 08:00; email is never held.
- Every message masks the policy number with `maskPolicy` (last 4 characters only).
- Templates exist in English and Hindi (`en`, `hi`); add both or neither. Unknown languages fall back to English.
- Never say "fraud" to a customer: FRAUD_HOLD is "under review" (REQ-NTF-053).
- Every `ClaimStatus` needs a status message (REQ-NTF-058). Check the union in `src/claims/claims.ts`.
