---
id: "adr:5c1e0a7b-3f2d-4b8e-9a61-d4e2f0c8b913"
title: "La revue d'interface passe dans void-frontend-design ; void-ui-review est retiré"
createdAt: "2026-12-20"
status: accepted
deciders: [Folpe, Claude]
---

# La revue d'interface passe dans void-frontend-design ; void-ui-review est retiré

## Contexte

`void-frontend-design` (14,2 Ko, chargé dès qu'un fichier `.tsx` change) portait la discipline
de construction. `void-ui-review` (8,6 Ko, à la demande) portait la revue d'une interface
existante. Les deux partageaient les interdits, la grille de lecture et les frontières. L'audit
du 2026-12-19 (`docs/plans/skill-audits/2026-12-19-comparaison-matt-pocock-gstack.md`) demande
la fusion avec un inventaire des états. Folpe a approuvé l'unité P6.R5 le 2026-12-19.

## Décision

`void-frontend-design` porte la construction et la revue : brief de l'experience-designer,
ordre de l'architecture d'information, registre, mobile d'abord sur les deux viewports, interdits,
règles de construction, test de slop à deux altitudes, critique, inventaire des états, audit
technique, modes de reprise ciblés et verdict indépendant de visual-craft-director sur les
captures de `void-qa`. `void-ui-review` est retiré ; `retired-skills.ts` enregistre `ui-review` et
`void-ui-review` avec `void-frontend-design` comme successeur, pour le contrôle des références.

## Alternative rejetée

Garder deux skills réduits. Rejetée : la revue répète les règles de construction, et deux
descriptions pour la même discipline dérivent.

## Conséquences

Le nom public `/void-ui-review` disparaît ; aucun renvoi n'existe à l'exécution. Le skill
toujours chargé passe de 14,2 à environ 6,3 Ko, revue comprise. Les décisions historiques qui
citent `void-ui-review` restent inchangées.
