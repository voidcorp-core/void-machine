---
name: void-form-pattern
description: Design React form validation, submission, error feedback and recovery. Use native forms or the project's React Hook Form and Zod stack; keep authorization and idempotence at the server boundary.
---

# form-pattern

Choose the form mechanism from the actual interaction and installed stack.
Native HTML can serve simple submissions. Use React Hook Form with a Zod resolver when its registration,
validation or shared form state earns the dependency. Field count alone does not decide.
Use Server Actions only when the framework supports them and the project has chosen that endpoint.

## Validation and submission

1. Keep one owner for shared input constraints, imported by client and server where compatible.
   Validate again at the server boundary; server-only policy and authorization belong to `void-security`.
   A successful client validation or Zod parse does not authorize the mutation.
2. Distinguish raw form input from parsed output when a schema coerces or transforms values.
   Use the installed resolver's input/context/output types; `z.infer` describes output, not every possible input.
   Check the actual RHF, resolver and Zod combination through project typechecking.
3. Preserve repeated fields with `FormData.getAll` and validate their collection shape.
   Converting the whole form to an object loses repeated values.
4. With RHF, submit through `handleSubmit`. Choose validation timing from the error experience.
   Await the submission promise and handle both expected rejections and rejected asynchronous work.
   `handleSubmit` does not swallow errors from the submission callback.
5. Preserve entered values on failure, show an actionable message, and permit a deliberate retry.
   Reset only after confirmed success when the product flow calls for it.
   `isSubmitting` helps represent pending work; it is not a server lock or an idempotency guarantee.
   `void-async-safety` owns required deduplication at the mutation boundary.

## Errors, focus and recovery

1. Give each control a persistent label. Associate its error text with the control and expose its invalid state.
   Announcements supplement that relation; an alert alone does not associate an error with a field.
2. After an invalid submission, move focus to a useful invalid control or an actionable error summary.
   RHF's focus behavior needs a registered, usable reference. Custom controls must forward it correctly.
3. Render a form-level rejection once, with useful recovery. A `root` error is not a focusable field.
   Choose focus deliberately when necessary and verify the actual announcement without duplicate noise.
4. Keep keyboard behavior, touch targets and mobile input/autofill hints appropriate to the field.
   Apply `void-accessibility` for the shared accessibility contract.

Form state can span several controls or steps under one meaningful owner.
`void-state-architecture` owns that scope; sharing a form does not require a global store.

## Verify the form being changed

Exercise invalid input without mutation, valid parsed values, server rejection, network rejection and a successful retry.
Check preserved values, useful focus and pending feedback through the rendered form.
Use the server owner's tests for authorization and any required duplicate-submission protection.
A button disabled during submission does not replace those tests.

`void-server-action` owns the endpoint when applicable. This skill supplies no application skeleton,
installed library combination, native invocation or passing consumer test.
