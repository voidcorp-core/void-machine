---
title: "Simplifier void-machine et livrer void-harness 9.0"
date: 2026-12-08
status: approved
authority: "Décisions explicites de Folpe du 8 décembre 2026"
decision: ../decisions-log/2026-12-08-skills-first-void-harness-9--748f9f23-42ad-4b6f-9f62-21a92af30712.md
---

# Simplifier void-machine et livrer void-harness 9.0

## Mandat et cadence

Ce plan conserve les décisions de Folpe pour les sessions suivantes.
Les PR portent l'état d'exécution ; ce document ne déclare aucune phase terminée par anticipation.
La demande explicite remplace la sélection de l'ancien programme pour cette mission, sans clore ses tickets.

1. Une branche et une petite PR par unité ; aucun push direct sur `main`.
2. Worktrees sous `${XDG_DATA_HOME:-$HOME/.local/share}/git-worktrees/void-machine/<branche>` ; checkout principal intact.
3. Sources canoniques seulement ; miroirs régénérés par `pnpm derive` et `pnpm --filter ./packages/cli build:assets`.
4. TDD pour la logique ; toutes les gates, `pnpm build` et `pnpm test` doivent réussir.
5. Merges réservés à Folpe, sauf mandat explicite ultérieur. Il a autorisé la fusion des PR prêtes pendant cette session.
6. Réglages GitHub, actions npm publiques et déploiements consommateurs demandent un accord au moment de l'action.
7. Commits conventionnels avec le pourquoi et le trailer de co-auteur réel.
8. Fin de phase : PR, retraits et preuves, résultats des validations, décisions encore attendues.

## Prérequis de la série

Au relevé initial, #614 à #618 sont ouvertes vers `develop` ; #615 précède #616.
Attendre leur merge avant de toucher leurs fichiers. Relire l'état distant avant chaque unité.
La promotion en brouillon vers `main` ne fait pas partie de cette autorisation de fusion.

Le benchmark de référence est conservé localement sous
`~/.local/share/skills-benchmark/2026-12-08/cohort-v2/reports/comparaison-finale.md`.
Les métriques, traces, protocole, empreintes et exclusions voisines restent les preuves originales.
Ne pas publier leurs traces brutes ni les transformer en gate.

## Phases et unités de livraison

| Phase | Unités petites et ordonnées | Preuve de sortie |
|---|---|---|
| 1. Décisions | ADR architecture et renommage ; doctrine « dépendre, ne pas copier » validée via `void-learn` | Liens vers décisions remplacées, sources seules modifiées, miroirs et contrôles cohérents |
| 2. Base | Contrôles TS ; commitlint ; fusion sécurité ; politique LLM ; fusion functional ; fusion context/checkpoint ; descriptions ; scripts non branchés | Chaque retrait nomme le risque repris, son propriétaire et les tests ; environ 33 skills, sans quota artificiel |
| 3. Packs | Une stack par unité parmi les 28 skills ; extraction des règles déterministes ; liste par stack | Types, builds et sondes des exemples conservés ; liste consommable par setup |
| 4. Agents | Architecte unique ; absorptions ciblées ; retraits restants ; budget de contexte | 13 rôles, responsabilité et sorties vérifiées, aucune référence orpheline |
| 5. Contexte | Implement ciblé ; déplacement des sections de philosophie ; bloc AGENTS de 2 à 3 Ko ; comparaison expérimentale | Même benchmark Claude/Codex, qualité et procédure examinées avant adoption |
| 6. Distribution | Setup ; vérification de version ; secrets ; merge Autopilot ; inventaire des comportements uniques ; retraits successifs | Installation, mise à jour, réparation et clone protégés sur les runtimes concernés |
| 7. Migration | Skill temporaire ; inventaire des installations ; une branche et PR par consommateur autorisé | Retraits et préservations affichés, rollback, version exacte et activation vérifiée |
| 8. Fin | Dépréciation npm ; renommage GitHub ; retrait du skill temporaire après dernière migration | Accords ponctuels, état distant relu, toutes les migrations confirmées |

Une phase peut contenir plusieurs PR. Ne pas regrouper les retraits indépendants pour atteindre un nombre cible.

## Rationalisation décidée

1. Remplacer `void-security-audit` par une couche d'environ 40 lignes dépendant de Cloudflare security-audit,
   puis la fusionner avec security-guidance dans `void-security`.
2. Remplacer `void-llm-cost-discipline` par une politique d'environ 30 lignes dépendant de `claude-api`.
3. Porter les contraintes de types dans tsconfig strict, `erasableSyntaxOnly`, Biome `noEnum` et `useExhaustiveSwitchCases`.
   Vérifier les capacités des versions résolues avant configuration. Supprimer `void-typescript-strict` après preuve du remplacement.
4. Porter les commits conventionnels dans commitlint, hook commit-msg et titres de PR en CI.
   Retirer `void-commit-discipline` après activation vérifiée des remplacements.
5. Fusionner le jugement restant de typescript-strict dans functional, sans recréer un doublon de tutoriels.
6. Fusionner context dans checkpoint. Conserver les protections utiles de reprise et de préservation du travail.
7. Réécrire les emprunts utiles du benchmark : réutilisation avant abstraction, revue du contrat et des standards,
   critères observables et preuves explicites. Ne pas ajouter de revue systématique supplémentaire.
8. Limiter chaque description à 250 caractères. Mesurer aussi la découverte réellement exposée ; ce plafond seul ne prouve pas un total sous 8 000.
9. Traiter les huit scripts de hooks non branchés et le commentaire d'exports inexacts de pack-nextjs après #617.
   Pour `axe-precommit`, vérifier la dépendance annoncée absente et le contrôle standard remplaçant avant retrait.

Conserver independent-code-reviewer, security-engineer, api-integration-engineer,
data-migration-engineer, frontend-engineer, visual-craft-director, experience-designer,
observability-sre-engineer, devex-docs-engineer, test-qa-engineer, performance-engineer et doctrine-critic.
Fusionner solution-architect, domain-architect et type-design-analyzer en un architecte.
Absorber migration-planner dans data-migration-engineer, silent-failure-hunter dans le relecteur,
accessibility-specialist dans visual-craft-director avec clavier, focus et noms accessibles,
et pdf-specialist dans `void-make-pdf`. Retirer code-explorer et product-challenger sur les preuves exigées.
Examiner les budgets contractuels de 12 000 à 14 000 tokens ; ne pas les présenter comme des consommations observées.

## Preuves avant suppression

Chaque PR de retrait cite au moins une preuve :

1. Un outil standard couvre mieux le travail, avec un cas positif et un cas négatif pertinents.
2. Un composant couvre le même risque, avec estimation du recouvrement et limites explicites.
3. L'élément n'a trouvé aucun défaut utile dans le corpus d'exécution examiné, dont la portée est indiquée.

L'absence de chargement durant un mois ne constitue pas cette troisième preuve.
Les taux de recouvrement sont des estimations expliquées, jamais une garantie de fiabilité équivalente.
Les tests de présence de mots ne prouvent pas le comportement d'un agent.
Garder les contrôles de découverte, résolution et compatibilité réellement consommés.
Transformer les modes d'échec récurrents en sondes déterministes, pas en prose supplémentaire.

## Comparaison avant adoption du contexte réduit

Rejouer les tâches de recherche de salles et de réservation du protocole existant, sur Claude et Codex.
Garder les modèles, effort, outils, budgets, répétitions et sondes de référence lorsque disponibles.
Déclarer toute divergence avant comparaison. Ne pas remplacer une cellule absente par zéro.
Respecter le quota Codex observé ; un arrêt de quota donne un résultat incomplet, pas un succès.

Comparer tokens totaux et cache séparément, temps, défauts détectés et procédure effectivement suivie.
Distinguer texte injecté, fichier ouvert, skill seulement disponible et contrôle réellement exécuté.
Garder copies fraîches, diffs anonymisés et revue indépendante ; fixer la règle d'adoption avant les essais.
Une baisse de qualité conduit au retour arrière du candidat et à un compte rendu.
Une preuve insuffisante ne vaut pas validation. Aucun score probabiliste ne bloque la CI.
Les sondes supplémentaires déjà définies sont rapportées séparément du score principal historique.

## Distribution et migration sans perte de protection

Vérifier sur les runtimes réels la découverte via symlinks, les conflits de noms,
le verrou, les commandes de hooks et leurs demandes d'approbation après une mise à jour.
Le comportement visé « une approbation » reste à démontrer ; ne jamais contourner une permission native.
Le contrôle de version doit borner aussi les attentes réseau, les reprises et la concurrence.
Le script de merge refuse données absentes, verdict périmé, checks incomplets et chemin protégé.

Avant chaque retrait de moteur, inventorier appels, comportements uniques et consommateurs réels.
Conserver les protections existantes jusqu'au branchement et à la preuve des remplacements.
Une ligne de commande ou un fichier installé ne prouve pas son invocation.

Recenser void-cortex, DECLIK, rekalibr, void-agents et les autres installations trouvées.
Réconcilier cet inventaire avec les 14 installations de la précédente release, sans supposer qu'il est encore complet.
Suivre pour chaque projet : PR, accord, version verrouillée, installation, mise à jour, réparation et activation constatées.
Ne modifier aucun projet consommateur, hook global ou CLI globale avant son autorisation.
Garder `void-migrate` jusqu'à confirmation de la dernière migration ; préserver les fichiers privés et divergents.

## Limites de cette phase documentaire

La phase 1 ne renomme aucun dépôt distant, ne publie rien et ne migre aucun consommateur.
Elle ne retire aucun moteur, hook ou contrôle actif. Le changement de doctrine source ne réinstalle pas le harnais local.
