import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dir = new URL('../../packages/core/src/skills/void-ui-architecture/', import.meta.url);
const raw = readFileSync(new URL('SKILL.md', dir), 'utf8');
const body = raw.replace(/^---[\s\S]*?---\n/, '');
const reference = readFileSync(new URL('references/stack-examples.md', dir), 'utf8');
/**
 * Sentences in order. Line breaks between words become one space; a code span keeps its exact
 * text, even across lines, so a padded or broken directive changes the pinned text.
 */
const sentencesOf = (text: string): string[] =>
  text
    .replace(/^[ \t]*- /gm, '')
    .replace(/`[^`]*`|(?:\n[ \t]*)+/g, (match) => (match.startsWith('`') ? match : ' '))
    .trim()
    .split(/(?<=[.;]) /);
/**
 * Each section as a heading and its sentences, after the text before the first section under the
 * empty heading. A list, not a map: a repeated or empty heading cannot hide another section, and
 * deeper headings stay inside the sentences, so a rule cannot be relabelled.
 */
const sectionsOf = (text: string): Array<readonly [string, string[]]> => {
  const [preamble = '', ...parts] = text.split(/^## /m);
  const sections = parts.map((part) => {
    const [heading = '', ...rest] = part.split('\n');
    return [heading, sentencesOf(rest.join('\n'))] as const;
  });
  return preamble.trim() === '' ? sections : [['', sentencesOf(preamble)] as const, ...sections];
};

/** The whole frontmatter, so a continuation line cannot extend the parsed description. */
const FRONTMATTER = "---\nname: void-ui-architecture\ndescription: Decide where UI code runs and who owns its state. Server and client boundary, URL, stale responses, caching, forms, failure states, routes. Use when building app screens.\n---\n";

/*
 * Every sentence below is pinned, in order, under its heading. A rule or a framework fact cannot
 * be dropped, negated, weakened or moved without changing these lists in the same commit.
 */
const RULES: Array<readonly [string, string[]]> = [
  [
    '',
    [
      '# UI architecture Decide who owns each value and where each piece of code runs before choosing a library.',
      'Framework specifics are in `references/stack-examples.md`;',
      'read it when the changed paths match.',
    ],
  ],
  [
    'Where code runs',
    [
      'Keep data access and confidential dependencies in server-owned modules behind services, and check input and authorization there.',
      'Put browser APIs, event handlers, state and effects in a client boundary.',
      'Keep it narrow without splitting coherent UI.',
      'Follow the import graph: a client marker makes a module and everything it imports client code, except a server function, which the client calls by reference.',
      'A module without the marker is not server code for that reason.',
      'Client code is also rendered to the initial HTML on the server unless the project skips server rendering for it.',
      'A browser API read during render then fails there or mismatches at hydration;',
      'read it in an effect or a handler.',
      'Server output passed to a client component stays server output;',
      'the client cannot run it again.',
      'A new server result needs a navigation or a server call.',
      'Cross the boundary only with values the framework serializes.',
      'Keep secrets and server-only modules out, and let the build reject a server-only import.',
      "Choose boundaries from the route's measured dependency graph and interaction cost, never from a fixed ratio.",
    ],
  ],
  [
    'Who owns state',
    [
      'Shareable navigation, filters and selection belong to the URL.',
      "Durable authoritative data belongs to the server, read through the project's fetching and cache.",
      'A temporary interaction or an unsaved draft is local state at its useful owner.',
      'Several components on one concern share the closest common owner: props, a reducer or a context.',
      'Cross-tree client state uses a store only when it simplifies lifetime and updates.',
      'Keep one owner per concern.',
      'A client cache or a draft never becomes the authority.',
      'Never put a confidential value in a URL.',
      'Measure a slowdown before changing the mechanism.',
      'To change the URL, copy the search parameters and change only the intended key.',
      'Keep repeated keys.',
      'Choose push or replace from the back and forward journey.',
      'An optimistic update defines its pending, rejected and reconciled states.',
      'It needs no offline queue.',
    ],
  ],
  [
    'Server responses',
    [
      "A read started before a confirmed mutation never overwrites that mutation's result: ignore, abort or merge it, or read again.",
      'A read error stays visible until authoritative data for the same scope replaces it.',
      'A mutation success that does not return that data does not clear it.',
      'A response replayed under an idempotency key describes the original request unless the contract says otherwise.',
      'It never overwrites newer state.',
    ],
  ],
  [
    'Caching',
    [
      'Decide the permitted staleness and the sharing scope before keys and invalidation.',
      'Read request identity outside a shared cache, authorize near the data and pass the authorized values explicitly.',
      'A URL or a route group does not prove authorization.',
      'Invalidate from the data that actually changed.',
      'A navigation does not replace invalidation.',
      "Choose stale-while-revalidate or immediate freshness from the mutation's actual requirement.",
      'Types and a build prove configuration, not freshness or isolation: exercise the route with distinct identities and controlled data.',
      'One log or a development refresh proves no cache behaviour.',
    ],
  ],
  [
    'Forms',
    [
      'One owner holds the shared input constraints for client and server.',
      'The server validates again and authorizes;',
      'a client parse authorizes nothing.',
      'Keep raw input and parsed output types apart when the schema transforms values.',
      'Read repeated fields as a list;',
      'converting a whole form to an object loses them.',
      'Await the submission and handle expected and unexpected rejections.',
      'Keep entered values and show an actionable message.',
      'Offer a retry only when the error contract says one is safe;',
      'check an unknown outcome first.',
      'Reset only after confirmed success.',
      'A pending flag is not a server lock or an idempotency key.',
      'Give each control a persistent label, associate its error text and expose its invalid state.',
      'After an invalid submission, move focus to the first invalid control or to an error summary.',
      'Render a form-level rejection once.',
    ],
  ],
  [
    'Waiting, failure and missing states',
    [
      'Place a boundary around content that waits or fails on its own, and keep the useful UI around it.',
      'Handle expected failures as values at their owner, and event-handler failures in the handler.',
      'Show no server detail to users;',
      'correlate with the error report instead of reporting in every boundary.',
      'Missing-resource UI is separate from failure UI.',
      'Once streaming starts the status can stay 200: verify the status, the UI and indexing separately.',
    ],
  ],
  [
    'Routes',
    [
      'Give a destination a route when it needs an address, an incoming link or history;',
      'otherwise keep local state.',
      'Group layouts by shared navigation and access.',
      'Keep public routes reachable while signed out;',
      'a redirect must not remove the only navigator that can show its destination.',
      'Separate session restoration from a confirmed signed-out state, and decide where an incoming link resumes.',
      'Route protection controls navigation only.',
      'The server authorizes data.',
      'Define the back and dismiss destinations, including when the app opens directly on a nested screen.',
    ],
  ],
  [
    'Proof',
    [
      'Exercise the change through the real router, build and rendered route: invalid input without a mutation, then valid input;',
      'server and network rejection;',
      'retry;',
      'response order (a read resolving after a mutation, a failed read followed by a successful mutation, a replay after the resource changed);',
      'back and forward;',
      'reload;',
      'focus;',
      'and the initial HTML before hydration.',
      'For navigation, also check signed-out public access, protected access, session restoration, sign-out and the rejection of an unknown destination.',
      'A pure function or a type check proves no navigation, hydration or caching.',
      'Report the checks not run.',
    ],
  ],
  [
    'Boundaries',
    [
      '`void-architecture` owns the services behind the UI.',
      '`void-security` owns authorization.',
      '`void-accessibility` owns names, keyboard and focus.',
      '`void-frontend-design` owns the visual layer.',
      '`void-observability` owns error reports.',
      '`void-async-safety` owns server idempotency.',
    ],
  ],
];

const REFERENCE: Array<readonly [string, string[]]> = [
  [
    '',
    [
      '# Stack examples for void-ui-architecture Facts checked against the versions named;',
      'recheck the installed version before relying on one.',
    ],
  ],
  [
    'React Server Components (Next.js 16.5 App Router)',
    [
      "`'use client'` marks a module and its imports as client code, except functions from a `'use server'` module, which the client calls by reference.",
      'Client Components are prerendered to HTML too, except one loaded through `dynamic()` with `ssr: false`.',
      'Import `server-only` in a server module so the build rejects a client import of it.',
      'Cache Components and the previous caching model have different contracts;',
      'never mix their options.',
      'With Cache Components, or the older `experimental.useCache` flag, cache explicitly with `use cache`;',
      'with neither, Next.js 16.5 rejects the directive.',
      'Keep request-dependent work outside shared cached scopes, behind a Suspense boundary.',
      '`use no cache` is not a cache or security control.',
      'Use the installed `cacheLife`, `cacheTag`, `revalidateTag`, `updateTag` and `revalidatePath`.',
      'A route pattern and a literal URL invalidate different scopes.',
      '`loading.tsx` is a Suspense fallback beneath its layout.',
      "`error.tsx` catches descendant render failures, not its own segment's layout or template, nor event handlers.",
      '`global-error.tsx` replaces the root and renders its own html and body.',
      'Error boundaries are Client Components.',
      'Since 16.3, `retry` fetches again and renders;',
      '`reset` clears the boundary without that data guarantee.',
      'Narrow a thrown value before treating it as an `Error`.',
      '`digest` correlates server logs;',
      'it is not a provider event id.',
      '`not-found.tsx` renders missing-resource UI;',
      'after streaming begins the response may stay 200.',
      '`searchParams` follows the framework contract, not a synchronous React prop.',
    ],
  ],
  [
    'React Hook Form with a Zod resolver',
    [
      'Submit through `handleSubmit`;',
      'it does not swallow errors thrown by the submission callback.',
      "Use the resolver's input and output types;",
      '`z.infer` describes the output only.',
      'Focus on error needs a registered, usable ref;',
      'custom controls must forward it.',
      'A `root` error is not a focusable field.',
      '`isSubmitting` shows pending work only.',
    ],
  ],
  [
    'Expo Router',
    [
      'Since SDK 53 the authentication guide uses protected routes;',
      'earlier SDKs use redirects.',
      'Expo CLI generates typed routes;',
      'check the compiler actually consumes them before claiming coverage, and never replace them with a hand-written path union.',
      'Types do not validate incoming values or access.',
      'Routing works in Expo Go;',
      'a development build is needed only for missing native capabilities.',
      'A file route alone does not set up Universal Links or App Links;',
      'verify platform link configuration and the real incoming journey.',
    ],
  ],
  [
    'Sources',
    [
      'Next.js 16.5.0 docs (caching, error and instrumentation file conventions);',
      'Expo Router docs (authentication, protected routes, typed routes);',
      'React Hook Form docs.',
    ],
  ],
];

describe('void-ui-architecture states exactly its reviewed rules and framework facts', () => {
  it('states exactly the reviewed rules and frontmatter, in agnostic words', () => {
    expect(raw.match(/^---\n[\s\S]*?\n---\n/)?.[0]).toBe(FRONTMATTER);
    expect(sectionsOf(body)).toEqual(RULES);
    expect(raw).not.toMatch(/\b(Next|React|Expo|Zod|Remix|Svelte|Vue)\b/);
  });

  it('ships exactly the reviewed framework facts', () => {
    expect(sectionsOf(reference)).toEqual(REFERENCE);
  });
});
