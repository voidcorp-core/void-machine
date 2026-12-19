---
id: "adr:c1f15731-20fa-4c0e-9a3a-c72d787a6829"
title: "Un catalogue unique remplace les packs"
createdAt: "2026-12-19"
status: accepted
deciders: [Folpe]
amends:
  - "adr:748f9f23-42ad-4b6f-9f62-21a92af30712"
---

# Un catalogue unique remplace les packs

## Contexte

La 9.0 prévoit une base et des packs par stack, proposés par `void-setup` selon les preuves du dépôt.
Chaque projet installe alors un sous-ensemble différent, et le choix dérive avec le temps.
Avant invocation, un runtime ne charge qu'une liste courte : nom et description sur Claude Code, nom et emplacement par défaut sur Codex.
Le contenu d'un skill se charge seulement à l'invocation.
Les mesures publiées montrent qu'un skill laissé au choix du modèle est souvent ignoré : 56 % de non-appel dans l'évaluation Vercel, 0 appel sur 150 dans l'évaluation des packs de gstack.

## Décision

1. Il n'y a plus de packs. Le catalogue entier s'installe dans chaque projet. `void-setup` ne propose plus de choix de packs.
2. Les skills de stack sont regroupés par stack et ne gardent que leurs pièges réels.
3. Un skill de stack ou de standard est chargé par une table de routage déterministe dans `void-implement` et `void-code-review`, selon les chemins du diff. Sur Claude Code, le champ `paths` s'ajoute en complément.
4. Les skills lancés seulement par une personne sortent de la liste du modèle sur les deux runtimes.
5. La connaissance d'un framework vient de la documentation de la version installée, indexée dans les instructions du projet. Elle n'est pas recopiée dans un skill.

## Alternatives écartées

- Packs choisis au setup : choix manuel qui dérive, aucun gain mesuré.
- Tout installer et compter sur le déclenchement implicite seul : non fiable selon les mesures citées.

## Coût de retour arrière

Revenir aux packs demande de rétablir la liste par stack dans `void-setup` et son contrôle.
Le contenu des skills n'en dépend pas.
