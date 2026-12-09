# Frozen specialist contracts at dispatch

A controller plan freezes each specialist identity and contract version. A later
catalogue may remove that identity or ship an incompatible version. Recomputing
input hashes from that catalogue never authorizes invocation of the old contract.

`observeMissionTeam` checks the effective plan, including validated explicit
migrations, against the current plan's catalogue entries. The controller still
owns selection: the check covers requested invocations and its required review
inputs reported missing. It runs before dispatch records requests or a closure.
`MISSION_SPECIALIST_CONTRACT` identifies the role, required version and available
version or absence. Restore matching assets or use a supported explicit migration.

An absent role outside those obligations does not block writer admission or a
bounded review which does not request it. Missing hashes remain missing; the CLI
neither manufactures proof nor substitutes a successor role. Historical plans,
completions and admitted preparation hashes retain their original identities.
The existing visual v2-to-v3 migration still requires its validated receipt and
fresh invocation, while retaining the original author's evidence obligation.

The command regression tests use a copied temporary catalogue and real planning,
Git and journal transitions. The archived solution-architect v2 fixture preserves
the actual pre-fusion contract for later catalogue changes. The path spy only
selects the isolated catalogue; shared delivery assets remain untouched.

`recoverStoppedMission` retains its existing conservative catalogue-wide check.
This change does not broaden recovery admission or migrate a stopped mission.
Restricting that separate check needs a recovery-specific reproduction and proof.
