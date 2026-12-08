---
skill: form-pattern
pack: harness-react
status: shipped
strategy: reduce
audit_date: 2026-12-09
---

# React form interaction judgment

Retain validation/submission choices, associated errors, useful focus and recovery.
The 2026-06-01 RHF/Zod adaptation supplied incomplete application code and universal library rules.
This revision removes that skeleton while preserving the 2026-06-19 repeated-FormData warning.

[RHF 7.93.0 implementation](https://github.com/react-hook-form/react-hook-form/blob/v7.93.0/src/logic/createFormControl.ts)
and [resolvers 5.3.0](https://github.com/react-hook-form/resolvers/blob/v5.3.0/README.md)
support the distinction between pending state and idempotence, raw input and transformed output,
and usable field references versus root errors. Rejected callbacks need handling.
Research read these exact sources on 2026-12-08; no installed RHF/resolver/Zod combination was executed.
The observed v7.0.12 resolver tag/manifest mismatch supports no v7 compatibility claim.

[WAI error association](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA21)
and [labels](https://www.w3.org/WAI/tutorials/forms/labels/) support the error contract.
Core accessibility remains the owner of the common rules; this skill retains the form-specific focus journey.
Core security and async safety own authorization and idempotence. Shared form state is allowed at its useful owner.

Consumer proof follows the changed form: invalid/valid input, business/network rejection, preserved values,
useful focus and successful retry. Server tests separately establish authorization and duplicate protection.
No consumer form, assistive interaction, library installation or passing application test is claimed here.
