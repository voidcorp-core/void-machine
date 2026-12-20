---
id: "adr:7ef1edcd-2ba0-4814-8d11-529ba1a39d24"
title: "Le découpage en plan passe dans void-ticket ; void-plan est retiré"
createdAt: "2026-12-20"
status: accepted
deciders: [Folpe, Claude]
---

# Le découpage en plan passe dans void-ticket ; void-plan est retiré

## Contexte

`void-plan` (10,1 Ko) et `void-ticket` (10,9 Ko) couvraient la même action : découper un
travail approuvé en unités ordonnées, puis les écrire dans le tracker. L'audit du 2026-12-19
(`docs/plans/skill-audits/2026-12-19-comparaison-matt-pocock-gstack.md`) propose la fusion
après vérification du contrat de l'autopilot. Matt Pocock fait les deux dans un seul skill,
`to-tickets`.

Vérification du contrat : aucun code ne lit le format d'un plan. L'autopilot lit le lien du
milestone vers le fichier de plan et l'appartenance des tickets au milestone. Les deux restent.

## Décision

`void-ticket` porte le découpage : tranches verticales, refactor large en expand, migrate,
contract, fichier `docs/plans/YYYY-MM-DD-<topic>-plan.md` avec sa frontmatter et sa table
`Execution handoff`, point de reprise sans tracker, recommandation de `void-plan-review` si
`high_risk`. Le ticket décrit un comportement, pas une procédure, avec une section hors
périmètre. `void-plan` est retiré ; `retired-skills.ts` enregistre `void-plan`, `plan` et
`writing-plans` avec `void-ticket` comme successeur, pour le contrôle des références.

## Alternative rejetée

Garder deux skills d'environ 4 Ko chacun. Rejetée : deux portes pour une même action, un
chevauchement relevé par l'audit, et deux descriptions qui dérivent.

## Conséquences

Le nom public `/void-plan` disparaît. Aucun renvoi n'existe à l'exécution : le registre des noms
retirés sert seulement au contrôle des références. La description de `void-ticket` couvre le plan
et le découpage, ce qui le fait trouver par la découverte native. Les fichiers
de plan existants restent valides, au même emplacement et au même format. Accord de Folpe le
2026-12-20.
