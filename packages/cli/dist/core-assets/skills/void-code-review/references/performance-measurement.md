# Check the number

A performance number is a claim. A change made for speed, a budget in the acceptance criteria or
"faster" in a PR body needs a measured number that survives these questions. Answer them from
runs, never from a reading of the code. A budget the acceptance criteria name, unmeasured,
inconclusive or exceeded, is a missing criterion and blocks. An unmeasured speed claim in prose
is a `QUESTION:`, never a result.

Before running anything, write the sentence you expect to ship ("p95 of `GET /invoices` 420 ms to
180 ms on 10k rows") and read what the measurement times, counts and ignores.

1. **What limits it?** Name the one resource or stage the time goes to: a core at 100%, a query
   plan, a serialized request chain, a 3 MB script parse. Profile in a run you do not report. A
   change that did not move the number missed the limiter.
2. **Do both sides run like production?** Production build and flags, the same data and versions,
   caches as warm or cold as users see them. A debug build, a cold cache or a missing index on one
   side compares configurations, not code.
3. **Is it possible?** Do the arithmetic. Removing a step that took 10% of the run cuts its time by
   at most 10%. A result past that limit needs an explanation (a freed lock, a warmer cache) or it
   measured a no-op or a bug.
4. **Did it fail?** Count errors, timeouts, retries and non-success responses, and check the output
   is right. Rejections are fast.
5. **Does it repeat?** At least 5 runs per side, alternating A, B, A, B. Report the median and the
   range. A gap inside the run-to-run range is no difference unless a paired test on the
   alternating runs (sign or signed-rank) shows a consistent shift. A new path with an absolute budget
   has no A side: report 5 runs against the budget. A one-run ballpark is allowed only when asked
   for, labelled as one run, with questions 4 and 7 answered.
6. **Does it matter?** Set the number beside the end-to-end path a user waits on, with realistic
   data and concurrency. A step that is 1% of the path can save at most 1%.
7. **Did the work happen inside the timer?** The request reached the server, the rows were read,
   the frame was painted, the result was used, and all of it before the timer stopped. Await the
   work inside the timed region; an unawaited promise times nothing.

The verdict leads: faster, slower, no measurable difference or inconclusive. Give the number with
its unit, the run count, the range and the limiter. It is inconclusive when the limiter is
unknown, a side ran untuned, fewer than 5 runs back a comparison, or questions 4 and 7 have no
answer; say which. Inconclusive counts as unmeasured.

## What to measure

- Web page: LCP, INP and CLS at the 75th percentile of field data, mobile and desktop apart; good
  is LCP at most 2.5 s, INP at most 200 ms, CLS at most 0.1. In the lab, the production build on a
  throttled mobile profile; a page load yields no INP, so script the interactions or use TBT as
  the proxy, and never present lab numbers as the field percentile.
- Bundle: the JavaScript and CSS the route loads, from the build output. Size is deterministic, so
  it is the first signal of a regression.
- Server: p50, p95 and p99 latency and throughput under load at realistic concurrency, with a
  constant arrival rate so slow responses do not hide the tail; never the mean of a few requests.
- Query: the database's plan with real execution on production-shaped data, such as PostgreSQL
  `EXPLAIN (ANALYZE, BUFFERS)`; row counts and the plan, not the timing of an empty table.
  `ANALYZE` runs the statement: wrap a write in a transaction you roll back, never on production.
- Memory: peak and steady state over a long run. Growth that does not level off is a leak
  candidate; two heap snapshots after the same repeated workload confirm it when objects keep
  accumulating that nothing should still hold.

A regression is a change for the worse past the baseline's range, or a new or larger breach of
the project's budget; a change that improves but stays over budget is an improvement and still a
budget miss. Without a budget or a baseline, report absolute numbers and say no comparison exists.
