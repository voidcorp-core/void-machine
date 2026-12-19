---
id: "adr:09d506b9-e9cf-4184-b47c-d364da8e57b1"
title: "Le projet porte ses outils standards ; void-setup ne les installe pas"
createdAt: "2026-12-19"
status: accepted
deciders: [Folpe]
amends:
  - "adr:748f9f23-42ad-4b6f-9f62-21a92af30712"
---

# Le projet porte ses outils standards ; void-setup ne les installe pas

## Contexte

La décision 9.0 prévoit que `void-setup` écrive les outils standards : tsconfig strict, règles
Biome, commitlint, Squawk, dependency-cruiser. Chaque outil géré par le harnais crée une charge
durable : versions et formats de configuration à suivre, conflits avec la configuration du
projet, et détection par stack pour le contrôle. `void-setup` branche déjà le pre-commit Git sur
les scripts `lint` et `typecheck` du projet, et la CI sur `lint`, `typecheck`, `test` et `build` :
un outil que le projet ajoute à ces scripts s'applique sans code du harnais. Un outil de message
de commit (commitlint) demande le hook `commit-msg` du projet ; le skill concerné le nomme.

## Décision

1. `void-setup` n'installe ni ne configure aucun outil standard.
2. Le skill qui porte une règle nomme son outil et la configuration exacte. Le projet l'adopte
   par un changement ordinaire, quand le sujet se présente.
3. Le mode contrôle vérifie seulement ce que `void-setup` écrit, et les skills externes déclarés
   absents. Il ne détecte pas la stack pour réclamer un outil.

## Alternatives écartées

- Installer chaque outil après accord : versions, formats et conflits restent à la charge du
  harnais pour chaque projet.
- Signaler les outils absents par stack sans les installer : heuristiques de détection à
  maintenir, et faux signalements dans les projets qui couvrent la règle autrement.

## Conséquences et retour arrière

Un projet peut rester sans l'outil tant que son sujet n'apparaît pas ; la règle reste dans son
skill et dans la revue. Revenir en arrière ajoute un écrivain par outil dans `void-setup`, avec
ses tests de fusion.
