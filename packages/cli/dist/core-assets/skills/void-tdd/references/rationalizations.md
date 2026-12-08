# void-tdd — rationalizations and their answers

Source: superpowers/test-driven-development. Load when you, the user or a worker argues for
skipping test-first. Each excuse has already been tried; here is why it fails.

| Excuse | Reality |
|---|---|
| "Too simple to test" | Simple code breaks. The test takes 30 seconds. |
| "I test afterward" | Tests that pass immediately prove nothing. |
| "Tests after reach the same goal" | After-tests answer "what does this code do." Before-tests answer "what should this code do." |
| "I tested it manually" | Manual is not systematic. No trace, not re-executable. |
| "X hours of work to delete = waste" | Sunk-cost fallacy. Keeping unverified code is debt. |
| "Keep as reference, write tests first" | You will adapt it. That is testing-after. |
| "Need to explore first" | OK. Throw away the exploration, restart in strict. |
| "Hard to test = design not clear" | Listen to the test. Hard to test = hard to use. |
| "TDD will slow me down" | TDD is faster than debugging in prod. |
| "Manual is faster" | Manual does not prove edge cases. You will re-test on every change. |
| "It is the spirit, not the ritual" | Violating the letter violates the spirit. |
| "This case is different because..." | Then ask the human for explicit permission. |

## When you are stuck

| Problem | Answer |
|---|---|
| Do not know how to test | Write the desired signature. Write the assertion first. Ask the user. |
| Test too complex | Design too complex. Simplify the API. |
| Must mock everything | Code too coupled. Use parameter injection (`void-hexagonal-architecture`). |
| Huge test setup | Extract helpers. Still complex? Rethink the design. |
