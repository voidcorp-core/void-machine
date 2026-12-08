# React conventions (`@voidcorp/pack-react`)

The pack guides React component boundaries, forms and state. RSC requires a compatible framework;
React alone does not make an unmarked module server-only. Follow `void-client-vs-server-component` for that distinction.

## Project UI layer

Keep `apps/<app>/src/components/` focused on presentation and interaction.
Receive prepared data through props; route data access and mutations through project services and endpoints.
This is the project's layer convention, not a ban on React Server Components loading data through services.
Keep confidential environment access and Server Actions in their server-owned modules, outside reusable UI.
Use effects for necessary external synchronization, not as the default data-loading architecture.

The `no-db-in-components` hook checks selected import text under the component path.
It does not traverse dependencies or certify RSC isolation. The framework build owns that technical boundary.

## Web primitives and design system

Use the project's `@repo/ui` primitives and existing tokens, with Radix-backed composites.
The pack supplies guidance, not a component library, token palette or `Tappable` implementation.
When a primitive is missing, put its reusable contract in the design system instead of copying it across apps.

`void-accessibility` owns semantics, labels, keyboard, focus, contrast, movement and the house 44 CSS px target floor.
Design and verify both mobile and desktop. `void-frontend-design` owns layout and visual choices.
The `require-img-alt` hook checks limited edit text; rendered accessibility and useful alternative text need their own evidence.

## Framework and platform composition

- `void-form-pattern` owns form validation, submission errors and recovery.
- `void-state-architecture` owns authority, lifetime and navigation state.
- `harness-nextjs` supplies the applicable App Router conventions.
- `harness-mobile` owns React Native semantics, native dimensions and safe areas.
  Shared design intent does not make DOM/Radix contracts or CSS pixels equivalent to native primitives and units.
