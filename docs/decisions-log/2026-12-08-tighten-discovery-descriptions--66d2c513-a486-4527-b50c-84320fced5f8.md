---
id: "adr:66d2c513-a486-4527-b50c-84320fced5f8"
title: "Limit discovery descriptions to 250 characters"
createdAt: "2026-12-08"
status: accepted
deciders: [Folpe]
supersedes: ["adr:81cbd775-9ba2-4e94-a172-47968ff44180"]
---

# Limit discovery descriptions to 250 characters

Folpe approved a 250-character ceiling during the version 9.0 simplification.
The prior policy permitted entries of up to 500 characters.
Only the core learning skill currently exceeds the new limit: 428 characters.

Use the existing YAML-aware gate and specialist contract validator with a hard
cap of 250. Keep the resolved-scalar boundary tests for core skills, pack skills,
agents and specialist contracts. Remove the duplicate regex-based description
assertion from the portable-frontmatter suite; the YAML gate covers the same
limit and correctly measures folded and quoted strings.

Shorten the learning skill's description without changing its procedure or human
approval requirement. Keep historical decisions unchanged. Per-entry length does
not certify an aggregate runtime context budget or a measured quality improvement;
those depend on the selected catalogue and the separate planned benchmark.

Keeping the non-blocking 251-500 allowance was rejected by the approved plan.
Reversal requires restoring both existing limits and their boundary tests.
