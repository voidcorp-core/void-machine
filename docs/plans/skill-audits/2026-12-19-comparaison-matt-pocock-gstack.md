---
title: "Audit comparatif : skills Void, mattpocock/skills et gstack"
date: 2026-12-19
status: accepted
authority: "Demande de Folpe du 19 décembre 2026 ; adoption des unités P6.R par Folpe le même jour"
sources:
  - "https://github.com/mattpocock/skills (commit 6634aff, MIT)"
  - "https://github.com/garrytan/gstack (commit 919b0d5, MIT)"
  - "https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f (LLM Wiki)"
plan: ../2026-12-08-void-harness-9-plan.md
---

# Audit comparatif : skills Void, mattpocock/skills et gstack

## Décision de Folpe

1. Garder nos skills. Les améliorer, les simplifier et combler les manques en distillant le meilleur des deux dépôts.
2. Ne pas installer ces dépôts et ne pas en dépendre. Citer chaque emprunt dans le `.source` du skill (licences MIT).
3. Garder les dépendances déclarées Cloudflare security-audit, Anthropic claude-api et impeccable. La doctrine « dépendre, ne pas copier » vaut pour les skills spécialisés d'un domaine ; la méthode reste à Void (décision du 2026-12-19).
4. Garder la même qualité. Une coupe sans preuve externe passe le protocole de la phase 5 avant adoption.

## Méthode

Lecture complète de 37 skills de base, 22 skills de packs et 13 agents (develop 92a9ff74).
En face : 39 skills de Matt Pocock et 67 skills de gstack, avec leurs mesures publiées.
Les chiffres de gstack viennent de gstack : PR maison, juge validé par un autre modèle.
Un verdict « un prompt simple suffit » sur nos skills reste un jugement, sauf mesure gstack citée.

## Verdict global

- Void gagne sur la sûreté de production et l'outillage déterministe : merge autopilot lié au SHA exact, `void-async-safety`, `void-migrations`, garde des secrets, installation projet verrouillée, contrôle de `void-setup`.
- Matt gagne sur la réflexion et l'architecture : skills de 2 à 6 Ko contre souvent 10 à 15 Ko chez nous, frontières par « deux adaptateurs = vraie frontière ».
- gstack gagne sur la mesure : coupe d'un skill battu par un prompt simple, revue au gain mesuré (78,9 % des bugs plantés contre 42,2 %).
- Le modèle d'installation de gstack (global, Bun, hooks globaux) est incompatible avec l'architecture 9.0.
- Le gist de Karpathy décrit un wiki personnel. Il relève de Cortex. Seule idée reprise : contrôle périodique des contradictions et liens morts du journal de décisions.

## Mesures externes qui touchent nos skills

| Skill gstack | Mesure | Effet chez nous |
|---|---|---|
| `/investigate` (debug) | +2,8 points, intervalle -5,8 à +11,4 ; +43 % de coût par correction | `void-debug` en dérive : retrait proposé, preuve I3 requise |
| `/cso` (audit sécurité) | 8 failles sur 51 contre 12 sur 51 avec un prompt simple | Méthode d'audit propre : retrait proposé ; couche Cloudflare gardée |
| plan-ceo-review | Aucune différence ; procédure non suivie | Angle CEO de `void-plan-review` : retrait proposé ; autres angles en P6.R8 |
| `/review` panel | 78,9 % contre 42,2 % ; second modèle +14,4 points | Règles de preuve et second modèle importés |
| Workflow ship sur Codex | Modèle seul égal sur 12 tâches sur 12, coût 7 à 11 fois | Réduire implement et la chaîne d'un worker |

## Tableau par sujet

| Sujet | Void | Meilleur | Action |
|---|---|---|---|
| Cadrer une idée | brainstorm 14,9 Ko | Matt grilling | Réécrire, cible 5 Ko |
| Écrire la spec | brainstorm étape 7 | Matt to-spec | Frontière de test la plus haute, aucun chemin de fichier, hors périmètre |
| Découper | plan 10,1 Ko + ticket 10,9 Ko | Matt to-tickets | Fusionner plan dans ticket après vérification du contrat autopilot |
| Contenu d'un ticket | ticket | Void + Matt AGENT-BRIEF | Comportement plutôt que procédure |
| Relire un plan | plan-review 2,9 Ko | aucun | Retirer |
| Reprendre une session | checkpoint 7,3 Ko | gstack context-save + Matt | 30 lignes, approches abandonnées, provenance, revérifier si HEAD a bougé ; cible 4 Ko |
| Capturer une leçon | learn 13,3 Ko | Matt retro | Règle mécanique vers un contrôle, jugement vers la prose ; cible 6 Ko |
| Rétrospective | retrospective + script | Void | Garder, ajouter un mode session |
| ADR | decide 4,3 Ko | Void | Garder |
| Écrire pour agents | claude-md 11 Ko | Matt + gstack write-skill | Test no-op, négation, échelle de corrections ; cible 4 Ko |
| Cycle d'un ticket | implement 27,4 Ko | Matt pour la taille | Cible 8 Ko ; garder dogfood, tri des rouges, anti-patch |
| TDD et tests | tdd 10,5 Ko + testing 5,8 Ko | mixte | Fusionner, cible 6 Ko ; carte de valeur d'un test (gstack) |
| Debug | debug 9,6 Ko | prompt simple | Retirer ; trois lignes dans tdd |
| Refactor | refactor 3,4 Ko | prompt simple | Retirer ; test de caractérisation dans tdd |
| Vérification | verify 5,4 Ko | gstack build-check | Fusionner dans implement ; zéro test exécuté = rouge |
| Revue | code-review 6,5 Ko + agent | gstack review | Règles de preuve, second modèle ; skill 3 Ko |
| Corps de PR | aucun | Matt pr | Six lignes dans implement : danger du merge, preuves |
| Merge manuel | merge 6 Ko | prompt simple | Retirer ; deux leçons vers autopilot |
| Autopilot | autopilot 37 Ko + noyau | Void | Garder, cible 12 Ko ; trois trous en P6.7 |
| Orchestration | orchestrate 13,3 Ko | Matt | Cible 4 Ko ; schéma d'événements vers la doc |
| Architecture, domaine, API | hexagonal + DDD + API, 37 Ko | Matt codebase-design, domain-modeling ; gstack contrat d'erreur | Un seul skill de 4 Ko |
| Direction des dépendances | prose | Matt dependency-cruiser | Config livrée + preuve qu'elle bloque |
| Style fonctionnel | functional 13,5 Ko | Void | Cible 5 Ko ; renvoyer au preset tsconfig |
| Async, idempotence | async-safety 14,7 Ko | Void | Garder ; fournisseurs en référence |
| Migrations | migrations 12,5 Ko | Void | Garder ; DDL interdits vers Squawk |
| Observabilité | observability 9,8 Ko | Void | Cible 3 Ko ; outils et config exacts |
| Sécurité | security + guard.mjs | Void + gstack | Classes d'autorisation (IDOR, rôle rétrogradé, liste/détail/téléchargement) ; couche Cloudflare gardée |
| Coût LLM | llm-cost 2,3 Ko | Void | Couche courte sur claude-api gardée |
| Docs de version | source-driven 9,8 Ko | Void | Cible 1,5 Ko ; types et docs du paquet installé d'abord |
| Construire une UI | frontend-design 14,2 Ko | Void | Règles statiques de design-lint ; corriger la contradiction pack-nextjs |
| Revue d'UI | ui-review 8,6 Ko | gstack design-review | Fusionner dans frontend-design ; inventaire des états |
| Accessibilité | accessibility 9,5 Ko | Void | Couper le manuel ; six règles de design-lint |
| QA | qa 11,9 Ko | gstack qa | Carte de contrats API/CLI/webhooks (utile sur Codex) ; passe pire cas |
| Performance | aucun | gstack benchmark | Référence « vérifier le nombre », pas de skill |
| Audit DX | devex-audit 2,6 Ko | gstack + Matt | Contrat d'erreur pour agents ; contrôles perfect-docs |
| PDF | make-pdf 5,4 Ko | Void | Politique d'images de gstack make-pdf |
| Installation | projet + verrou | Void | Garder |
| Santé | check.mjs + void-doctor | Void | Retirer void-doctor |
| Contexte passif | 37 skills visibles | Matt + gstack | Skills humains hors liste ; budget agrégé |

## Agents

Garder : relecteur indépendant, sécurité, migrations de données, intégration d'API, tests et QA (avec matrice d'états), performance sur gros diff.
Fusionner : SRE dans le relecteur, doctrine-critic dans l'architecte, frontend avec visual-craft.
Retirer : experience-designer, devex-docs-engineer.

## Packs

Garder les pièges réels (11) : server-action, env-validation, rate-limit-strategy, turbo-pipeline-tuning, cache-component-pattern, client-vs-server-component, state-architecture, eas-build-profile, expo-config-plugins, expo-router-pattern, ota-update-strategy.
Fusionner : package-extraction, instrumentation-setup, loading-error-boundaries, form-pattern.
Retirer : parallel-routes-slots, route-group-decision, install-prompt-ux, manifest-checklist.
Remplacer dependency-direction par une config dependency-cruiser.
Geler service-worker-strategy et offline-first-mutation : la PWA est hors de la stack actuelle.
Folpe a choisi le catalogue unique : les packs disparaissent (unité P6.R6).

## Défauts trouvés

1. `void-setup/packs.json` met `.gitkeep` dans la base : la commande d'installation contient `-s .gitkeep`.
2. `analyze.mjs` accepte les préversions ; `check.mjs` et `version-check.mjs` les refusent.
3. `void-doctor` annonce `disable-model-invocation: true` absent de son frontmatter.
4. La relecture de `void-plan` saute le point 3.
5. `void-frontend-design` affirme puis nie que pack-nextjs livre des tokens.

## Trous de l'autopilot

1. Aucun contrôle des hunks qui affaiblissent une preuve : test retiré, ignoré ou focalisé, seuil ou timeout relâché, `--no-verify`, `continue-on-error`, catch vide.
2. Un head sans aucun check passe sur le seul verdict (`loop-checks.ts`, état `none`).
3. Aucun contrôle de la base après merge trouvé dans `loop.ts` (recherche textuelle seulement).

## Gouvernance retenue

1. Entrée : un skill entre sur un échec observé, s'il ne se compose pas avec l'existant. Un rejet devient un fichier hors périmètre.
2. Registre : une ligne par skill, hook et script, avec charge passive, charge invoquée et statut. Budget agrégé vérifié par anti-bloat.
3. Sortie : mesurer d'abord le plus chargé ; un résultat nul est expliqué avant la coupe ; chaque coupe est listée.
4. Preuve : protocole de la phase 5, trois essais par cellule.
5. Tests : pas de tests qui épinglent la prose d'un skill.
