---
id: "adr:d312bcc8-6e69-423d-8dd9-0d2edf2d5fdf"
title: "Livrer la 9.0 sans fichier de doctrine universelle"
createdAt: "2026-12-18"
status: accepted
deciders: [Folpe]
amends:
  - "adr:748f9f23-42ad-4b6f-9f62-21a92af30712"
---

# Livrer la 9.0 sans fichier de doctrine universelle

## Contexte

En 8.x, `AGENTS.md` fait lire `PHILOSOPHY.md` (21 Ko) à chaque session. L'installateur de
skills ne livre que des skills ; un dossier `.void/` signale une installation 8.x.
Le benchmark A/B/C ne mesure aucun gain de qualité médiane des textes complets.
Son seul écart critique côté Codex porte sur un état asynchrone périmé, règle désormais tenue
par `void-state-architecture` (pack React), et chaque cellule ne compte qu'un essai.
La plupart des règles de `PHILOSOPHY.md` ont déjà un propriétaire : skill, pack ou outil.

## Décision

1. La 9.0 ne livre aucun fichier de doctrine universelle, ni skill dédié.
2. Chaque règle utile garde un propriétaire principal, cité en premier dans la
   [table des propriétaires](../plans/2026-12-18-philosophy-owners.md) ; les autres cités l'appliquent. Les orphelines utiles
   rejoignent leur skill ou leur pack ; le jugement irréductible tient en un bloc d'environ
   1 Ko qu'écrit `void-setup` dans `AGENTS.md`.
3. La doctrine projet reste au projet, à la racine : `PROJECT-DOCTRINE.md`. `void-learn`
   l'écrit là en 9.0 et garde `.void/PROJECT-DOCTRINE.md` pour les installations 8.x.
4. `packages/core/src/PHILOSOPHY.md` reste livré par la CLI 8.x jusqu'au retrait de celle-ci.

Ce choix remplace, pour `PHILOSOPHY.md` seulement, le maintien du texte A décidé à la clôture
de la phase 5. Les autres textes A restent en place.

## Alternatives écartées

- Un skill `void-doctrine` portant le texte complet : il conserve un coût de lecture
  quotidien sans gain mesuré, et duplique des règles déjà tenues ailleurs.
- Un fichier de doctrine dans le skill `void-setup` : même coût, et un second sujet pour ce skill.

## Conséquences et retour arrière

Les règles propres à une stack portées par un pack (Server Actions, env validé) ne
s'appliquent plus hors des projets concernés ; `void-security` garde ses défauts Drizzle et Better-Auth. Les règles de style de nommage cèdent aux
conventions et aux linters du projet. Revenir en arrière coûte un skill de plus et une ligne
du bloc `AGENTS.md`.
