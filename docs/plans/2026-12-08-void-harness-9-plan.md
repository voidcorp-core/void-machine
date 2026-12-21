---
title: "Simplifier void-machine et livrer void-harness 9.0"
date: 2026-12-08
status: approved
authority: "Décisions explicites de Folpe du 8 décembre 2026"
decision: ../decisions-log/2026-12-08-skills-first-void-harness-9--748f9f23-42ad-4b6f-9f62-21a92af30712.md
---

# Simplifier void-machine et livrer void-harness 9.0

## Objet et reprise

Ce plan conserve le mandat complet, ses dépendances et ses critères de fin.
Il complète les décisions approuvées. Il ne prouve pas leur exécution.
Les PR portent l'état distant. Le checkpoint local conserve les observations datées, commits, worktrees et preuves.
Après compactage, relire ce plan, le checkpoint, puis les états Git et GitHub avant toute mutation.
Ne pas recréer une unité dont le commit existe déjà.

La demande explicite remplace la sélection de l'ancien programme pour cette mission, sans clore ses tickets.
Aucun fournisseur de progression ni consentement autopilot n'est ajouté par ce document.
Une session poursuit les unités explicitement mandatées ; elle n'infère pas une autorisation depuis un ancien reçu.

## Mandat, autorisations et cadence

1. Une branche et une petite PR par unité. Aucun push direct sur `main`.
2. Worktrees sous `${XDG_DATA_HOME:-$HOME/.local/share}/git-worktrees/void-machine/<branche>`.
3. Le checkout principal reste intact, y compris ses fichiers ignorés.
4. Modifier les sources canoniques. Régénérer les miroirs avec `pnpm derive` et `pnpm --filter ./packages/cli build:assets`.
5. TDD pour toute logique. Toutes les gates, `pnpm build` et `pnpm test` doivent réussir.
6. Folpe a ensuite autorisé la fusion des PR prêtes pendant cette session. Les intégrer séquentiellement, après vérification du SHA exact.
7. Cette autorisation exclut la promotion en brouillon vers `main`, les réglages GitHub, les publications et les déploiements consommateurs.
8. Réglages GitHub, actions npm publiques et modifications des installations demandent un accord au moment de l'action.
9. Préparer un résultat concret et vérifié avant cet accord. Poser une seule question si un choix de Folpe bloque.
10. Commits conventionnels avec le pourquoi et le trailer de co-auteur réel. Ne jamais modifier les versions à la main.
11. Fin de phase : numéros des PR, retraits avec preuves, gates et tests, décisions encore attendues.
12. Préserver les travaux locaux, archives de récupération et fichiers consommateurs divergents. Ne jamais les supprimer par supposition.

Les PR #614 à #618 constituent les prérequis historiques ; #615 précède #616.
Relire leur état avant de toucher leurs fichiers. Le checkpoint distingue ce qui est déjà intégré.
La correction documentaire #620 suit sa revue et ses checks propres. Elle ne vaut pas preuve du benchmark Void.
La PR #560 reste séparée. Les anciennes réparations Git et la release 8.0.1 ne doivent pas être rejouées.

## Architecture finale attendue

1. Les skills vivent dans le projet : copie canonique dans `.agents/skills`, liens depuis `.claude/skills`, fichiers commités et version verrouillée.
2. Aucune installation personnelle ou globale en double. Vérifier les collisions : Claude privilégie un skill personnel homonyme.
3. Deux hooks d'agent seulement : garde des secrets avant lecture ou écriture, puis vérification de version.
4. Chaque hook utilise une commande courte et fixe vers un script livré dans un skill. Aucun hook global.
5. Le hook de version s'exécute au plus une fois par jour et termine en deux secondes au plus.
6. Il reste silencieux sans réseau. Il ignore CI, worker autopilot et arbre sale.
7. Il propose la mise à jour. Après accord, l'agent lance `npx skills update`, vérifie puis commite.
8. Les autres contrôles déterministes passent dans les outils standards, Git pre-commit ou commit-msg, et la CI.
9. `void-setup` remplace init et doctor. Il complète une installation existante sans écraser ses adaptations.
10. L'autopilot intègre en local par des scripts de skill testés, Node et Git seulement (`adr:559cdd1c`).
11. Chaque avance exige une revue indépendante du changement exact, une vérification verte et aucun chemin protégé.
12. Il ouvre une seule pull request finale et ne merge jamais. La CI, puis une personne ou la file de merge, décident.
13. Le dépôt consomme sa sortie et conserve une protection active pendant toute la transition.
14. Le produit devient void-harness en version 9.0. Les skills gardent le préfixe `void-`.

Le comportement visé « une approbation Codex » doit être démontré après une mise à jour.
Ne jamais contourner une permission native pour satisfaire cette cible.
Le retrait de la CLI suit le déplacement de ses comportements utiles et uniques.
La cible skills-first ne commande pas une nouvelle publication de CLI par défaut.

## Doctrine validée

> Dépendre, ne pas copier. Lorsqu’un skill externe couvre mieux un besoin, déclarer cette dépendance et vérifier sa présence.
> Ne pas recopier son contenu. Réécrire seulement les adaptations propres à Void, avec leur provenance.

Folpe a validé cette formulation via void-learn.
Le 2026-12-19, il l'a limitée aux skills spécialisés d'un domaine : la méthode reste à Void ([décision](../decisions-log/2026-12-19-own-the-method-skills--5c04402c-0f10-4ddb-bc58-905010ad75a1.md)).
Déclarer Cloudflare security-audit, Anthropic claude-api et impeccable selon les besoins.
Vérifier leurs sources, licences, versions, installation projet et comportement réel avant intégration.
Une recommandation externe ne donne aucune autorisation de changer les produits consommateurs.
Les décisions acceptées restent immuables ; une nouvelle décision remplace l'ancienne.

## Inventaire et preuves transversales

| Unité | Travail et sources | Critère de fin |
|---|---|---|
| I1 | Inventorier AGENTS/CLAUDE, skills, règles Cursor, architecture, spécifications et instructions Markdown | Registre avec chemin, octets, propriétaire canonique, miroirs et portée active ou historique |
| I2 | Classer chaque affirmation : reformulation du code, applicable mécaniquement, jugement irréductible | Correspondance affirmation → contrôle ou justification concise ; aucune catégorie implicite |
| I3 | Relier chaque retrait à une preuve et un successeur | PR avec risque, cas positifs/négatifs, limites et estimation motivée du recouvrement |
| I4 | Mesurer les chargements et consommations observés | Distinguer présent, injecté, ouvert et exécuté ; non-usage seul sans valeur de suppression |
| I5 | Tenir le registre de reprise | Commits exacts, PR, validations, exclusions, artefacts durables et prochaine action physique |

Une suppression exige au moins une preuve :
1. Un outil standard couvre mieux le travail.
2. Un composant couvre le même risque, avec estimation du recouvrement et limites.
3. Aucun défaut utile n'a été trouvé dans le corpus d'exécution examiné, dont la portée est explicite.

Un mois sans chargement ne prouve pas le troisième cas.
Les tests de présence de mots ne prouvent pas le comportement d'un agent.
Les décisions historiques acceptées ne sont pas supprimées pour réduire la découverte.
Les textes devenus inutiles quittent les chemins actifs après activation du contrôle remplaçant.
Les échecs récurrents deviennent des tests ou lints, pas des instructions supplémentaires.
Un benchmark probabiliste reste un signal. Il ne devient jamais une gate CI.

## Ordre et règle de sortie commune

Les phases 1 à 8 restent ordonnées. La recherche préparatoire peut précéder une phase ; son adoption attend ses dépendances.
Chaque ligne ci-dessous est une unité candidate à une petite PR.
Scinder une ligne si son diff ne permet plus une revue claire. Ne pas regrouper des retraits indépendants pour atteindre un quota.

Pour chaque unité :
1. Relire le diff et les changements concurrents. Confirmer la source canonique et le périmètre.
2. Écrire un test comportemental en échec avant la logique. Conserver la preuve rouge puis verte.
3. Modifier la source, régénérer les miroirs et supprimer les références actives devenues fausses.
4. Vérifier découverte, alias retirés, reçus d'installation et préservation des modifications locales si concernés.
5. Exécuter le catalogue de gates applicable, le build et les trois suites de `pnpm test`.
6. Obtenir une revue indépendante proportionnée sur le commit exact.
7. Publier une PR avec preuves, limites et retour arrière. Ne pas modifier son corps pendant une CI en cours.
8. Après actualisation de la base, résoudre les conflits et refaire les vérifications affectées.
9. Vérifier les checks du nouveau SHA et ceux de la file de merge. Un job sauté n'est pas une preuve d'exécution.
10. Confirmer le merge distant, synchroniser seulement le worktree d'intégration propre, puis conserver les preuves.

Le catalogue actuel couvre versions, anti-bloat, références, lint, dérivés, publication, taille, build, self-host, types et tests.
Les contrôles de décisions et de documentation restent applicables via les gates existantes.
Ne pas affaiblir une gate pour faire passer la transition.
Le nombre de tests peut diminuer après suppression justifiée d'un doublon ; expliquer la couverture conservée.

## Phase 1 : décisions structurantes

Dépendance : prérequis historiques intégrés avant modification des mêmes fichiers.

| Unité | Livrable | Acceptation |
|---|---|---|
| P1.1 | ADR skills-first, deux hooks, setup, verrou et distribution | Remplace explicitement la décision npx-primary du 2026-07-21 ; transition et retour arrière définis |
| P1.2 | Doctrine « dépendre, ne pas copier » via void-learn | Formulation validée, provenance, licences, contrôles de présence ; miroirs cohérents |
| P1.3 | Renommage void-harness 9.0 et vocation Machine/Cortex | Amendement du 2026-10-29 ; intention, mémoire, autorisation et acceptation restent avec Cortex |
| P1.4 | Plan exhaustif et reprise durable | Tous les engagements de ce document ont un propriétaire, une preuve attendue et une dépendance |

La phase documentaire ne renomme aucun dépôt distant et ne migre aucun consommateur.
L'ADR acceptée ne prouve pas que la nouvelle architecture est déjà livrée.

## Phase 2 : skills de base

Dépendance : phase 1. Base observée : 40 skills, cible environ 33, sans quota artificiel.

| Unité | Travail canonique | Acceptation et dépendances internes |
|---|---|---|
| P2.1 | Biome noEnum et useExhaustiveSwitchCases | Sondes réelles positives/négatives ; documenter exemptions const/ambient et branche default |
| P2.2 | Preset tsconfig strict avec erasableSyntaxOnly | Compilateurs compatibles réels ; enums et propriétés de constructeur refusés ; solution valide acceptée |
| P2.3 | Commitlint en commit-msg et CI titres de PR | Messages valides/invalides, injection shell inoffensive, activation locale et limites consommateurs explicites |
| P2.4 | Descriptions de tous les skills et agents ≤250 caractères | YAML réel, bornes 250/251, descriptions pliées/citées, agrégat de découverte mesuré séparément |
| P2.5 | Retirer typescript-strict, fusionner son jugement utile dans functional | Après P2.1/P2.2 ; contrôles effectifs vérifiés ; aliases anciens vers functional ; pas de doublon DDD |
| P2.6 | Retirer commit-discipline | Après P2.3 ; activation vérifiée sur le périmètre ; pourquoi, cohérence et attribution conservés dans implement |
| P2.7 | Couche security-audit ~40 lignes, puis security-guidance → security | Dépendance Cloudflare déclarée ; adaptation Void et garde des secrets conservées ; anciens noms résolus |
| P2.8 | Politique llm-cost ~30 lignes | Dépendance claude-api ; ne pas étendre des règles Claude à tous les fournisseurs sans preuve |
| P2.9 | context → checkpoint | Reprise, préservation, état chez son propriétaire et action suivante conservés ; références migrées |
| P2.10 | Améliorer les skills gardés avec les emprunts utiles | Réécriture sourcée ; revue du contrat, réutilisation et preuves ; aucune revue systématique ajoutée sans preuve |
| P2.11 | Traiter huit hooks non branchés | Preuve individuelle et contrôle remplaçant ; vérifier aussi les utilisateurs manuels et la distribution globale |
| P2.12 | Corriger le commentaire pack-nextjs | Après #617 ; exports réellement disponibles et références vérifiés |
| P2.13 | Mettre à jour README et inventaire actif | Commandes, nombres et limites cohérents avec ce qui existe ; objectif 9.0 distinct du comportement actuel |

P2.1 et P2.3 dans le dépôt seul ne prouvent pas l'activation dans les projets consommateurs.
Préparer la transmission des contrôles standards ; maintenir les protections actuelles jusqu'à preuve du remplacement.
Le plafond de 250 caractères ne prouve pas à lui seul un total sous 8 000 caractères.

Huit hooks à traiter dans `packages/core/src/hooks/` :
1. anti-ai-slop-grep : heuristique lexicale ; mesurer le recouvrement avec la revue frontend.
2. axe-precommit : vérifier la dépendance axe-static annoncée absente ; préférer sondes rendues et contrôle clavier réel.
3. llm-cost-precommit : limites des recherches textuelles au fichier entier ; conserver les risques couverts ailleurs.
4. migration-lint : comparer Squawk ; vérifier son activation et les erreurs actuelles de glob/grep.
5. migration-pr-template : mots présents dans la PR ne prouvent pas rollback ou verrouillage.
6. tsc-noemit-precommit : remplacer par le typecheck effectif du projet ; vérifier les commandes configurées.
7. ubiquitous-language-lint : distinguer vocabulaire du domaine et absence d'un mot dans un diff partiel.
8. viewport-screenshot-gate : noms mobile/desktop ne prouvent pas des captures ni leur revue.

Pour chaque retrait de skill, vérifier `pnpm skills:check-references`, manifestes, descriptions, aliases et comptes dérivés.
Tester la suppression d'une copie gérée intacte et la préservation d'une copie modifiée.
Conserver les archives de provenance ; éviter les références actives orphelines.

## Phase 3 : packs et outils standards

Dépendance : phase 2. Unité par stack, puis consolidation de la liste consommée par setup.

| Unité | Pack et skills à examiner | Sortie |
|---|---|---|
| P3.1 | mobile : eas-build-profile, expo-config-plugins, expo-router-pattern, ota-update-strategy | Règles déterministes dans les outils de la stack ; jugement concis et compatibilité vérifiée |
| P3.2 | monorepo : dependency-direction, package-extraction, service-package, turbo-pipeline-tuning | Directions testées avec outil standard ; limites d'extraction et jugement architectural conservés |
| P3.3 | nextjs : cache-component-pattern, instrumentation-setup, loading-error-boundaries, parallel-routes-slots, route-group-decision | APIs de la version installée vérifiées ; exemples construits ; aucun export fictif |
| P3.4 | pwa : install-prompt-ux, manifest-checklist, offline-first-mutation, service-worker-strategy | Validation manifeste et sondes offline/reprise ; distinctions navigateur explicites |
| P3.5 | react : accessibility-check, client-vs-server-component, form-pattern, state-architecture | Contrôles accessibles et frontières réelles ; aucun test de prose substitué au comportement |
| P3.6 | server : background-job-pattern, drizzle-migration-safe, env-validation, rate-limit-strategy, server-action, testing-server-modules, webhook-handler-pattern | Types, validations, Squawk et sondes limites selon risque ; migrations et idempotence préservées |
| P3.7 | Liste des skills par stack | Donnée validée et consommable par setup ; aucune copie manuelle concurrente |

Tous les noms ci-dessus portent le préfixe void-.
Les 28 skills reçoivent la même preuve de maintien, fusion ou retrait que la base.
Lire la documentation officielle de la version installée avant de configurer Biome, tsconfig, Squawk ou dependency-cruiser.
Ne pas prendre une installation d'outil pour une preuve de son invocation en CI.

## Phase 4 : agents

Dépendance : phase 3. Sources : cinq agents Markdown et seize contrats spécialistes YAML.
Les sorties générées ne sont pas une deuxième source.

| Unité | Changement | Acceptation |
|---|---|---|
| P4.1 | solution-architect + domain-architect + type-design-analyzer → un architecte | Frontières, langage du domaine et états invalides couverts ; suppression du recouvrement documentée |
| P4.2 | migration-planner → data-migration-engineer | Plans réversibles, expand-contract, verrouillage et preuves conservés |
| P4.3 | silent-failure-hunter → independent-code-reviewer | Erreurs avalées, promesses ignorées et retours ignorés couverts sans diluer la revue |
| P4.4 | accessibility-specialist → visual-craft-director | Clavier, focus, noms accessibles et preuves rendues explicitement conservés |
| P4.5 | pdf-specialist → void-make-pdf | Entrées sûres, rendu fidèle, pagination et preuves préservés |
| P4.6 | Retirer code-explorer et product-challenger | Preuve du remplacement ou corpus sans défaut utile ; non-usage insuffisant |
| P4.7 | Examiner les contrats de contexte | Budgets annoncés 12 000–14 000 tokens distingués des consommations observées |
| P4.8 | Vérifier les treize rôles résultants | Découverte Claude/Codex, contrats, références, manifestes et descriptions cohérents |

Rôles conservés :
independent-code-reviewer, security-engineer, api-integration-engineer, data-migration-engineer,
frontend-engineer, visual-craft-director, experience-designer, observability-sre-engineer,
devex-docs-engineer, test-qa-engineer, performance-engineer et doctrine-critic.
L'architecte fusionné porte le total à treize. Son nom final doit rester cohérent avec les références.

## Phase 5 : contexte et évaluation avant adoption

Dépendance : phase 4. Préparer des candidats réversibles sans les déclarer validés.

| Unité | Travail | Acceptation |
|---|---|---|
| P5.1 | Réduire void-implement | Une ligne de contrôle par sujet ; standard chargé selon domaine du diff ; brief ciblé par sous-agent |
| P5.2 | Répartir PHILOSOPHY | Worktrees, HITL/learn, mobile-first et stack vers leurs skills ; résidu AGENTS de 2 à 3 Ko |
| P5.3 | Pré-enregistrer protocole, grille et règle d'élagage | Fichiers figés avant le premier essai ; aucun seuil choisi après lecture des résultats |
| P5.4 | Exécuter les conditions A/B/C | Trois réplicats frais par tâche et runtime ; mêmes tâches et paramètres que la référence |
| P5.5 | Auditer les traces et noter en aveugle | Juge distinct, artefacts anonymisés, sondes automatiques, fuites et exclusions publiées |
| P5.6 | Adopter ou revenir en arrière | Règle pré-enregistrée appliquée ; qualité et procédure conservées ; quota insuffisant signalé |

Référence locale :
`~/.local/share/skills-benchmark/2026-12-08/cohort-v2/reports/comparaison-finale.md`.
Conserver protocole, runner, configuration, empreintes, exclusions et rapports voisins.
Les traces brutes restent locales ; la PR reçoit les résultats nécessaires à la revue.

### Référence textuelle conservée avant réduction

La référence textuelle A est le commit ac3ef20a240682f3ebdd318b449930216fc144a4.
Il précède l'adoption des réductions de skills et d'agents de cette série.
Conserver les blobs, chemins, octets et empreintes des instructions canoniques de ce commit.
Le manifeste local baseline-text-a.json accompagne les preuves de reprise.
Ne pas remplacer cette référence par « le dernier develop » après les phases 2 et 4.
La référence expérimentale historique 8.0.1 reste distincte, au commit 0a98e8ed1b9745075880d8eb92152fa9d58a9a23.

Au pré-enregistrement, fixer les commits propres A/B/C sur un même socle exécutable.
Le matériel textuel A provient de la référence conservée ; B et C appliquent les réductions annoncées.
Documenter le montage et les écarts nécessaires à sa compatibilité, avant les essais.
Ne pas réintroduire du code ancien seulement dans A. Auditer le diff des conditions pour prouver cette séparation.

### Protocole à figer avant les essais

1. Reprendre les deux tâches réelles : recherche de salles/capacité, puis réservations/conflits/annulation/idempotence.
2. Conserver le protocole de référence, ses amendements et ses limites : 300 secondes simple, 600 secondes complexe.
3. Conserver modèles, effort, outils et budgets lorsque disponibles. Pré-enregistrer toute divergence.
4. Référence observée : Codex 0.174.0, gpt-6-astra high ; Claude 2.1.339, claude-opus-5-5 high.
5. Utiliser les abonnements existants. Ne pas basculer vers une API facturée pour contourner le quota.
6. Limiter la concurrence à deux ; appliquer le même contrat de délégation et compter les tokens et le temps des enfants.
7. Comparer A, textes actuels complets ; B, textes du domaine ; C, racine minimale sans skill ou doc supplémentaire.
8. Utiliser un socle exécutable commun. Les commits des conditions ne diffèrent que par le texte testé.
9. Créer trois sessions et copies isolées par condition, tâche et runtime. Aucun historique partagé.
10. Garder les sondes cachées hors du sandbox candidat. Conserver l'isolation du serveur et du navigateur.
11. Définir une grille objective avec défauts, acceptation, build, types et tests. Séparer qualité et conformité procédurale.
12. Pré-enregistrer une règle d'élagage chiffrée, par exemple un gain médian minimal de deux points pour garder le texte plus volumineux.
13. Définir aussi les échecs critiques qui interdisent l'adoption, les égalités, données manquantes et comparaisons par runtime.
14. Anonymiser diffs et artefacts : retirer branches, SHA, noms de conditions et notes avant notation.
15. Employer un modèle juge distinct des exécutants. Noter seulement les diffs et artefacts, avec les sondes automatiques.
16. Auditer séparément les transcriptions : texte injecté, fichiers réellement ouverts, commandes et délégation réellement exécutées.
17. Signaler toute fuite ou contamination. Ne pas relancer sélectivement un mauvais résultat pour améliorer le score.
18. Rapporter les sondes de stress supplémentaires séparément du score historique, sans modifier rétroactivement celui-ci.

Stress déjà identifié : GET initial retardé après création, réponse perdue puis annulation/rejeu, rafraîchissement retardé concurrent d'une annulation.
La référence prévoit 20 sondes HTTP et deux UI pour simple, 25 HTTP et une UI composée pour complexe.
Ses résultats sont exploratoires : cellules Codex incomplètes, faible discrimination du score principal et entrées majoritairement cachées.
Un ratio de tokens ne mesure pas directement le coût ni le quota.
Une cellule absente n'est jamais un zéro ; ne pas calculer une médiane à trois réplicats avec un seul essai.
Si le quota empêche la comparaison, conserver l'état « non validé » et rendre compte.
Si la qualité baisse, revenir en arrière et expliquer les défauts.
Les obligations explicites de sécurité ne disparaissent pas sur la seule base de deux tâches.

Tableau de bord attendu : condition, tâche, runtime, réplicats valides, tokens/cache, temps, défauts détectés, procédure et exclusions.
Ajouter les docs jamais ouvertes, les effets utiles ou nuisibles du texte et la décision d'élagage.
Transformer les échecs récurrents reproductibles en tests déterministes.

## Phase 6 : distribution et retrait mesuré des moteurs

Dépendance : phase 5 adoptée. Garder le harnais publié actif pendant le développement de son remplacement.

| Unité | Travail | Acceptation |
|---|---|---|
| P6.1 | Format projet, verrou et liste de packs | Copie .agents, liens .claude, provenance et version exacte ; résolution native réelle |
| P6.2 | void-setup : analyse et dialogue | Détection stack, questions utiles, base et packs proposés ; accord avant installation |
| P6.3 | void-setup : écriture idempotente | AGENTS/CLAUDE/doctrine, Git, CI, hooks ; compléter sans écraser ; aucun outil standard installé (décision du 2026-12-19) |
| P6.4 | void-setup : contrôle | Remplace doctor ; vérifie ce que setup écrit et les skills externes déclarés absents ; erreurs et commande de réparation exploitables ; aucune détection d'outil par stack |
| P6.5 | Hook de version | TTL quotidien, borne totale deux secondes, offline silencieux, skips CI/worker/arbre sale |
| P6.6 | Garde des secrets | Lecture/écriture couvertes sur Claude/Codex ; commandes fixes ; tests adverses et absence de fuite |
| P6.7 | Intégration locale et pull request unique | Worker parti de la tête d'intégration ; revue indépendante liée au SHA, verdict gardé seulement aux conditions de la décision ; chemin protégé confié à une personne ; avance en `--ff-only` local, un ticket à la fois ; une seule pull request finale, jamais mergée par l'autopilot ; code de merge distant retiré ; compléments ci-dessous |
| P6.8 | Conformance de la nouvelle distribution | Installation, mise à jour, réparation, clone frais, symlinks, conflits de noms et approbations vérifiés |
| P6.9 | Mesurer le reste du CLI et des moteurs | Inventaire appels, consommateurs, risques uniques et recouvrement des remplaçants |
| P6.10 | Déplacer chaque comportement utile unique | Script de skill testé, contrat préservé, branchement réel avant retrait |
| P6.11 | Retirer les composants devenus inutiles | CLI, mission-engine, harness-graph, self-host et manifeste à empreintes examinés séparément ; le skill void-doctor part avec la commande doctor, le contrôle de void-setup reste le seul chemin de santé |
| P6.12 | Vérifier l'auto-consommation | Contrôle actif pendant tout le basculement ; builds reproductibles depuis fichiers versionnés |
| P6.13 | Documentation et release préparée | README, architecture, installation, mise à jour, réparation, compatibilité et identité exacts |
| P6.14 | Disponibilité officielle 9.0 | Release/tag Git du canal skills-first, artefact et verrou exacts ; installation puis update démontrés depuis ce canal |

Le hook de version doit borner réseau, reprises et concurrence. Tester cache frais/périmé, horloge et échec réseau.
Une proposition de mise à jour ne vaut jamais consentement.
L'intégration locale refuse l'avance `--ff-only` sur un verdict absent, périmé ou d'un faux auteur indépendant, et sur un chemin protégé.
Réutiliser un verdict exige `git patch-id --verbatim` identique sur le diff complet, aucun fichier du ticket touché par la nouvelle base et des vérifications vertes.
Tester la course entre revue, lecture de la tête et avance de la branche d'intégration.
Conserver la protection de consentement (`schemaVersion: 3`). Le worktree d'un worker refuse tout push par une URL de push propre au worktree ; une ref distante de sa branche refuse l'intégration.
Un ticket protégé ne compte pas comme intégré avant le merge de sa pull request ; la branche locale intègre ensuite la branche d'intégration du dépôt.
La reprise reconstruit la frontière depuis les trailers `Void-Ticket` de la branche d'intégration et les enregistrements d'intégration.
La même unité réécrit `AGENTS.md`, `docs/AUTOPILOT-AUTHORITY.md`, `docs/WORKTREES.md` et le skill, et retire `merge-hold.json`.
Ne pas transformer l'intégration locale en deuxième orchestrateur.

Les builders actuels refusent les symlinks distribués : adapter explicitement la nouvelle frontière, avec tests.
Ne pas supposer que le paquet peut transporter les liens projet tels quels.
Vérifier les copies installées, leurs permissions et les orphelins.
Les builds ne lisent ni état privé, ni home, ni horloge.

Le README doit décrire la forme livrée à chaque étape.
Après retrait d'un concept, retirer aussi ses instructions actives et ses commandes périmées.
Le changement d'identité et la version suivent les mécanismes de release approuvés ; aucun bump manuel.

P6.14 relie la préparation à la migration. Le canal cible distribue les skills depuis une release Git versionnée.
Vérifier sa compatibilité effective avec l'installateur skills et son verrou avant toute installation consommateur.
Préparer le tag, les notes et les empreintes avec les mécanismes de release approuvés.
La promotion protégée reste humaine. Présenter le résultat à Folpe avant sa publication officielle.
Toute action npm publique ou tout réglage GitHub garde son accord ponctuel distinct.
Ce jalon ne prescrit pas une publication de CLI. Aucun consommateur ne migre vers un artefact local présenté comme officiel.

### Refonte issue de l'audit du 2026-12-19

Source : [audit comparatif Void, Matt Pocock et gstack](skill-audits/2026-12-19-comparaison-matt-pocock-gstack.md).
Folpe a approuvé ces unités le 2026-12-19. Ordre : P6.R0, puis P6.7, puis P6.R1 à P6.R8, avant P6.8.
Décisions liées :
[Void possède ses skills de méthode](../decisions-log/2026-12-19-own-the-method-skills--5c04402c-0f10-4ddb-bc58-905010ad75a1.md)
et [un catalogue unique remplace les packs](../decisions-log/2026-12-19-single-skill-catalogue--c1f15731-20fa-4c0e-9a3a-c72d787a6829.md).
P6.7 suit [l'intégration locale avec une seule pull request](../decisions-log/2026-12-19-autopilot-integrates-locally-one-pull-request--559cdd1c-38e3-40d9-a953-5f3db4ce8593.md), qui remplace le merge distant sur verdict local.
La première limite la doctrine « dépendre, ne pas copier » aux skills spécialisés d'un domaine.
Cloudflare security-audit, Anthropic claude-api et impeccable restent des dépendances déclarées.
La seconde remplace la liste de packs de P3.7, P6.1 et P6.2.

| Unité | Travail | Acceptation |
|---|---|---|
| P6.R0 | Corriger les défauts relevés par l'audit | `.gitkeep` hors de la base ; tags stables seulement, refusés de la même façon par analyse, contrôle et version ; frontmatter de void-doctor ; relecture complète de void-plan ; contradiction pack-nextjs retirée |
| P6.R1 | Gouvernance et déclenchement | Budget agrégé de taille dans anti-bloat, sans registre généré (règle 8 d'`AGENTS.md`) ; règles de nom et de description tirées des docs Anthropic et OpenAI ; skills que le modèle ne doit jamais lancer seul hors liste sur Claude et Codex après vérification des chaînes (`adr:d27ece75`) |
| P6.R2 | Réflexion et suivi | brainstorm, plan, ticket, checkpoint, learn et claude-md réécrits aux cibles de taille de l'audit ; contrat lu par l'autopilot préservé |
| P6.R3 | Livraison | implement à 8 Ko au plus ; tdd et testing fusionnés ; verify absorbé ; revue avec règles de preuve et second modèle de l'autre runtime en mode strict (`adr:aced1936`) ; orchestrate retiré, ses règles de délégation dans implement (`adr:564003c3`) ; autopilot à la cible de l'audit ; implement ne pilote plus la commande `mission` |
| P6.R4 | Architecture et standards | Un skill de conception (architecture, domaine, contrat d'erreur) ; functional, observability et source-driven aux cibles de l'audit ; classes d'autorisation dans security ; configs dependency-cruiser et Squawk livrées comme références dans leur skill, preuve de blocage exécutée dans la CI de ce dépôt |
| P6.R5 | Interface et QA | ui-review fusionné dans frontend-design ; règles statiques ; QA sans navigateur et passe pire cas ; référence de mesure de performance ; contrat d'erreur pour agents dans devex-audit |
| P6.R6 | Catalogue unique | Packs retirés de setup et du contrôle ; un skill par stack réduit à ses pièges ; table de routage par chemins dans implement et code-review ; `paths` sur Claude ; skills de stack comptés dans le budget de P6.R1 sur les deux runtimes ; index de la doc installée écrit par setup |
| P6.R7 | Agents | Treize rôles ramenés à huit ; remplace la liste conservée de la phase 4 ; fusions avec couverture conservée |
| P6.R8 | Mesure avant adoption | Candidats au retrait passés au protocole de la phase 5 ; évaluation de déclenchement reproductible, signal hors CI ; implement et chaîne d'un worker mesurés avant et après |

Chaque réécriture garde le contrat observable du skill et cite ses emprunts dans `.source`.
Chaque retrait reste soumis à I3 : PR avec risque, cas, limites et estimation du recouvrement.
Les mesures de gstack sont des entrées de I3, pas un substitut. Elles portent sur des skills gstack, publiées par gstack.
Elles appuient le cas 2 pour debug et pour la méthode d'audit de sécurité propre.
Pour plan-review, seul l'angle CEO est mesuré ; les autres angles attendent P6.R8.
Les retraits fondés sur un jugement sont préparés comme candidats réversibles et adoptés seulement par P6.R8.
Concernés : refactor, merge, les deux agents retirés, et la fusion de plan dans ticket.
Si la qualité baisse, revenir en arrière.

Pour P6.7, la collecte de la revue liste au relecteur les hunks qui affaiblissent une preuve : test retiré, ignoré ou focalisé, seuil ou timeout relâché, `--no-verify`, `continue-on-error`, catch vide.
La pull request finale liste les tickets et les reçus de revue, et prouve qu'elle ne touche aucun chemin protégé. Sa CI, puis une personne ou la file de merge, décident.
Les contrôles de l'audit sur les checks distants deviennent sans objet : l'autopilot ne merge plus à distance.

## Phase 7 : migration des installations

Dépendance : phase 6 et disponibilité officielle P6.14 confirmée. Les 14 installations 8.0.1 forment une référence historique, pas une preuve de migration 9.0.
La commande globale est une surface distincte ; ne pas la compter comme une quinzième installation projet.

| Unité | Travail | Acceptation |
|---|---|---|
| P7.1 | Réconcilier l'inventaire réel | Les quatorze reçus historiques rapprochés des installations présentes ; ajouts et absences expliqués |
| P7.2 | Construire void-migrate temporaire | Détecter 8.x, aperçu précis retrait/conservation, dry-run, refus sans accord, reprise et rollback |
| P7.3 | Tester les cas de migration | Copie gérée, copie modifiée, installation partielle, hook global partagé, liens cassés, panne puis réparation |
| P7.4 | Préparer une branche et PR par projet | void-cortex, DECLIK, rekalibr, void-agents et chaque autre projet trouvé ; préservation des travaux locaux |
| P7.5 | Exécuter après accord propre au déploiement | Retirer seulement les éléments attribués à l'ancien harnais ; appeler void-setup |
| P7.6 | Aligner exactement sur la version publiée | Verrou, provenance, empreinte et résolution effective ; build local seulement transitoire |
| P7.7 | Vérifier chaque runtime et installation | Installation, mise à jour, réparation et nouvelle session réellement observées ; aucune amélioration validée perdue |
| P7.8 | Retirer void-migrate | Seulement après confirmation de la dernière migration et clôture des exceptions |

Tenir localement une ligne par installation : projet, PR, accord, version, runtimes, contrôles, activation, rollback et écarts.
La liste ne doit pas exposer les chemins privés dans une PR publique.
L'ancien reçu Cortex ne prouve pas qu'une nouvelle session a abandonné une ancienne interdiction.
Préserver les améliorations validées du build local Cortex jusqu'à leur présence dans la version officielle commune.
Ne pas remplacer Cortex par une release ciblée plus pauvre.

Le nettoyage couvre l'ancienne CLI, les fichiers gérés, les hooks projet et les hooks globaux attribués au harnais dans ~/.codex.
Ne pas supprimer les configurations ou approbations d'autres outils.
Présenter les changements globaux avant leur accord ponctuel.
La distribution skills-first implique de réconcilier l'ancienne commande globale avec la nouvelle installation, sans laisser deux autorités actives.
Les essais réels sur consommateurs demandent l'accord de déploiement ; les fixtures locales peuvent être préparées auparavant.

## Phase 8 : fin et identité publique

Dépendance : toutes les migrations confirmées, documentation et nouvelle installation vérifiées.

| Unité | Travail | Acceptation |
|---|---|---|
| P8.1 | Préparer la dépréciation de voidmachine | Message exact vers la nouvelle installation, cible et retour arrière évalués |
| P8.2 | Demander l'accord npm au moment de l'action | Exécuter npm deprecate seulement après cet accord ; relire le résultat public |
| P8.3 | Préparer le renommage GitHub | Liens, badges, workflows, dépendances, remotes et redirections inventoriés |
| P8.4 | Faire exécuter ou autoriser le renommage | Folpe agit ou donne un accord ponctuel ; vérifier le dépôt void-harness et ses liens |
| P8.5 | Fermer la transition | Aucune installation transitoire restante, quatorze lignes réconciliées, CLI globale traitée, PR et preuves archivées |

Ne pas fusionner automatiquement la promotion vers main.
Les autorisations données pour 8.0.1 ne valent pas accord npm, renommage ou déploiement 9.0.
La version officielle commune doit conserver les améliorations validées, y compris celles du build Cortex transitoire.

## Reprise après interruption

1. Lire ce plan et le checkpoint du worktree d'intégration. Préserver l'ancien checkpoint du checkout principal.
2. Vérifier branche, HEAD, arbre et worktrees. Comparer les commits locaux aux PR avant de recréer du travail.
3. Lire les reçus de revue et validations. Distinguer preuve locale, CI du head et CI de merge.
4. Relire les PR distantes : un ancien état vert ou ouvert peut avoir changé.
5. Vérifier les autorisations applicables. Un résultat enregistré ne constitue pas un consentement.
6. Reprendre l'action physique indiquée au checkpoint, puis actualiser ce dernier.
7. Ne nettoyer un worktree qu'après preuve de merge et absence de travail local utile.

Le checkpoint local garde les chemins des preuves, leurs empreintes, les commits et les limites connues.
Il ne remplace ni les PR, ni les permissions natives, ni les décisions acceptées.
