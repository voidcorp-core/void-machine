# Check the number

A performance number is a claim. A change made for speed, a budget in a ticket or "faster" in a PR
body needs a measured number that survives these questions. Answer them from runs, never from a
reading of the code. Unmeasured, a speed claim is a `QUESTION:`, never a result.

Before running anything, write the sentence you expect to ship ("p95 of `GET /invoices` 420 ms to
180 ms on 10k rows") and read what the measurement times, counts and ignores.

1. **What limits it?** Name the one resource or stage the time goes to: a core at 100%, a query
   plan, a serialized request chain, a 3 MB script parse. Profile in a run you do not report. A
   change that did not move the number missed the limiter.
2. **Do both sides run like production?** Production build and flags, the same data and versions,
   caches as warm or cold as users see them. A debug build, a cold cache or a missing index on one
   side compares configurations, not code.
3. **Is it possible?** Do the arithmetic. Removing a step that took 10% of the run makes it at most
   about 11% faster. A result past that limit measured a cache, a no-op or a bug.
4. **Did it fail?** Count errors, timeouts, retries and non-success responses, and check the output
   is right. Rejections are fast.
5. **Does it repeat?** At least 5 runs per side, alternating A, B, A, B. Report the median and the
   range. A gap inside the run-to-run range is no difference.
6. **Does it matter?** Set the number beside the end-to-end path a user waits on, with realistic
   data and concurrency. A step that is 1% of the path can save at most 1%.
7. **Did the work happen?** The request reached the server, the rows were read, the frame was
   painted, the result was used. An unawaited promise times nothing.

The verdict leads: faster, slower, no measurable difference or inconclusive. Give the number with
its unit, the run count, the range and the limiter. It is inconclusive when the limiter is unknown,
a side ran untuned, or questions 4 and 7 have no answer; say which.

## What to measure

- Web page: LCP, INP and CLS at the 75th percentile, field data when it exists; in the lab, the
  production build on a throttled mobile profile. LCP under 2.5 s, INP under 200 ms, CLS under 0.1.
- Bundle: the JavaScript and CSS the route loads, from the build output. Size is deterministic, so
  it is the first signal of a regression.
- Server: p50, p95 and p99 latency and throughput under a load tool at realistic concurrency, not
  the mean of a few requests.
- Query: `EXPLAIN (ANALYZE, BUFFERS)` on production-shaped data; row counts and the plan, not the
  timing of an empty table.
- Memory: peak and steady state over a long run; growth that does not level off is a leak.

A regression is a change past the project's budget, or past the baseline's range; without either,
report absolute numbers and say no comparison exists.
