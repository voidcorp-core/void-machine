---
title: "PHILOSOPHY.md : propriétaire de chaque règle en 9.0"
date: 2026-12-18
decision: ../decisions-log/2026-12-18-no-universal-doctrine-file--d312bcc8-6e69-423d-8dd9-0d2edf2d5fdf.md
---

# PHILOSOPHY.md : propriétaire de chaque règle en 9.0

Preuve exigée par le plan 9.0 avant tout retrait : chaque règle a un propriétaire, ou une raison
de disparaître. Motifs : (1) un outil standard couvre mieux ; (2) un composant couvre le même
risque ; (3) bloc `AGENTS.md` écrit par `void-setup` (P6.3a) ; (4) retirée, avec sa raison.
Le premier propriétaire cité est le principal ; les suivants appliquent la règle.

| Section | Règle | Propriétaire 9.0 | Motif |
|---|---|---|---|
| Stack assumption | Vocation Cortex/Machine, délégation proportionnée | `docs/MACHINE-VOCATION.md` (dépôt), `void-orchestrate` | 2 |
| Stack assumption | Hypothèse TypeScript + web | Packs activés par `void-setup` | 2 |
| Three pillars | Sécurité, puis performance, puis DX | Bloc `AGENTS.md` | 3 |
| 1. Safety | Iron Law, test rouge d'abord | `void-tdd` | 2 |
| 1. Safety | Validation aux frontières de confiance, Zod | `void-security` | 2 |
| 1. Safety | Boucles, files et délais bornés | `void-async-safety`, `void-rate-limit-strategy`, `void-llm-cost-discipline` | 2 |
| 1. Safety | Pas de `any` | Linter et `tsc` strict du projet, `void-functional` | 1 |
| 1. Safety | Toute erreur traitée | `void-functional` (erreurs comme valeurs) | 2 |
| 1. Safety | Fonctions cohésives, formateur du projet | Formateur et linter du projet, `void-code-review` | 1 |
| 2. Performance | Esquisser réseau, disque, mémoire, CPU avant un design | Bloc `AGENTS.md` | 3 |
| 2. Performance | Ressource la plus lente d'abord, lots, plan de contrôle | Agent `performance-engineer` sur demande | 4, conseil générique sans défaut observé |
| 3. DX | « Toujours dire pourquoi » | Validation de commit du projet (commitlint), `void-implement`, `void-decide` | 1 |
| 3. DX | snake_case, unités en suffixe, symétrie des noms, ordre du fichier | Conventions et linter du projet | 4, contredit souvent la convention du dépôt |
| 3. DX | Commentaires en phrases | `void-code-review` | 4, goût sans défaut observé |
| 3. DX | Pas de tiret cadratin ni d'emoji décoratif | Bloc `AGENTS.md` | 3 |
| Wing Chun | Pas de conteneur d'injection | `void-hexagonal-architecture` | 2 |
| Wing Chun | Pas de bus CQRS | `void-domain-driven-design`, `void-hexagonal-architecture` | 2 |
| Wing Chun | Pas de paquet fourre-tout | `void-package-extraction` (pack monorepo), ajouté | 2 |
| Wing Chun | Pas de service de feature flags | Bloc `AGENTS.md` (économie de moyens) | 3 |
| Wing Chun | Radix, pas d'ARIA refait | `void-accessibility`, `void-frontend-design` | 2 |
| Wing Chun | ADR pour un choix structurel durable | `void-decide` | 2 |
| Wing Chun | Quatre questions : retirer, KISS, un propriétaire, couches utiles | `void-implement`, passe de revue, ajouté | 2 |
| Delivery economy | Applicabilité proportionnée, arrêt aux critères | `void-implement` | 2 |
| Quality bar | Dépendances maintenues, docs de la version résolue | `void-source-driven-development` | 2 |
| Quality bar | Livrer complet : tests, types, erreurs, chargements, mode sombre | Bloc `AGENTS.md` | 3 |
| Quality bar | Finition visuelle, mouvement, texte et DX font partie du livrable | `void-ui-review` (mode `polish`), `void-frontend-design` | 2 |
| Anti-rustine | Lire la doc de la version installée | `void-source-driven-development`, `void-implement` | 2 |
| Anti-rustine | Cause racine, pas de rustine, mock fidèle | `void-debug`, `void-tdd`, `void-implement` (passe anti-rustine) | 2 |
| Hard rules | Logger du projet, pas de console | `void-observability`, linter du projet | 1 |
| Hard rules | Pas de `process.env` en code métier | `void-security`, `void-env-validation` (pack server) | 2 |
| Hard rules | Nommage de fichier du pack actif | Conventions du projet et packs | 4, déduit du dépôt |
| Hard rules | Pas de SQL concaténé, Drizzle | `void-security` | 2 |
| Hard rules | Better-Auth ou Clerk | `void-security` | 2 |
| Hard rules | Emplacement des Server Actions | `void-server-action` (pack server) | 2 |
| Hard rules | Exception projet : doctrine projet avec ADR ; pas de règle universelle sans contrôle | `void-learn`, `void-decide` | 2 |
| Worktrees | Emplacement, réutilisation, cycle de vie, déplacement | `void-autopilot`, ajouté ; `void-implement` y renvoie | 2 |
| Mobile-first | Double qualité mobile et bureau | `void-frontend-design`, `void-accessibility`, `void-ui-review` | 2 |
| Dépendre, ne pas copier | Déclarer un skill externe et vérifier sa présence, ne pas le recopier | `AGENTS.md` du dépôt (sourcing), règle écrite en clair | 2 |
| Self-evolution | Trou du harnais en issue, HITL strict | `void-learn` | 2 |
| Compound engineering | Capture délibérée, jamais d'écriture automatique | `void-learn` | 2 |
| Exclusions | Hors périmètre : stratégie, design system, QA, livraison | Descriptions des skills concernés | 4, chaque skill borne déjà son sujet |

## Bloc `AGENTS.md` visé (P6.3a)

Environ 1 Ko, écrit et tenu par `void-setup` entre ses marqueurs :

1. Sécurité, puis performance, puis DX : quand deux s'opposent, la première gagne.
2. Esquisser les coûts réseau, disque, mémoire et CPU avant un design non trivial.
3. Livrer complet : tests, types, états d'erreur et de chargement, mode sombre si l'interface en a un.
4. Économie de moyens : ni service de feature flags, ni couche sans responsabilité propre.
5. Pas de tiret cadratin ni d'emoji décoratif.
6. Lire `PROJECT-DOCTRINE.md` au début de chaque session (import natif dans `CLAUDE.md`) ; une nouvelle règle passe par `void-learn`.
7. Invoquer un skill par son nom : `/void-implement` dans Claude Code, `$void-implement` dans Codex.
