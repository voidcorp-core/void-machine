---
id: "adr:ba5ddde4-e5af-4781-8909-af034f00fe40"
title: "Un seul skill de conception, void-architecture, remplace hexagonal, DDD et API"
createdAt: "2026-12-21"
status: accepted
deciders: [Folpe, Claude]
---

# Un seul skill de conception, void-architecture, remplace hexagonal, DDD et API

## Contexte

`void-hexagonal-architecture`, `void-domain-driven-design` et `void-api-and-interface-design`
pesaient 37 Ko et se renvoyaient la même frontière : où vit le code, ce que veulent dire les mots
du domaine, ce que promet un module. L'audit du 2026-12-19
(`docs/plans/skill-audits/2026-12-19-comparaison-matt-pocock-gstack.md`) demande un seul skill de
conception, avec le contrat d'erreur. Folpe a approuvé l'unité P6.R4 le 2026-12-19 et le nom
`void-architecture` le 2026-12-21.

## Décision

`void-architecture` porte les modules et les coutures, le placement et le sens des dépendances,
le modèle de domaine, les contrats publics avec leurs erreurs, les interdits par défaut et la
preuve. Une config dependency-cruiser de référence, `references/dependency-cruiser.json`, bloque
les directions interdites ; ce dépôt l'exécute sur des fixtures. Les trois anciens skills sont
retirés ; `retired-skills.ts` les enregistre avec `void-architecture` comme successeur.

## Alternative rejetée

Garder trois skills réduits. Rejetée : chaque skill renvoyait aux deux autres pour la même
décision, et trois descriptions pour une seule discipline dérivent.

## Conséquences

Les noms publics `/void-hexagonal-architecture`, `/void-domain-driven-design` et
`/void-api-and-interface-design` disparaissent ; aucun renvoi n'existe à l'exécution. Les
installations existantes gardent les anciens dossiers jusqu'à la phase 7. Les décisions
historiques qui citent les anciens noms restent inchangées.
