---
id: "adr:748f9f23-42ad-4b6f-9f62-21a92af30712"
title: "Distribuer void-harness 9 par des skills locaux et des outils standards"
createdAt: "2026-12-08"
status: accepted
deciders: [Folpe]
supersedes:
  - "legacy:2026-07-21-public-mit-npx-supersedes-marketplace-only"
  - "adr:21424ca9-48ce-4b9e-a559-3d23d44481b4"
  - "adr:0eb524e6-9cc5-4ba1-898b-ab454c8ef2bc"
  - "adr:f3e97601-5e6a-4896-a026-2d59096d32b1"
---

# Distribuer void-harness 9 par des skills locaux et des outils standards

## Contexte et autorité

Folpe a décidé cette cible le 8 décembre 2026 après les audits du dépôt et du benchmark.
Cette décision autorise une transition par petites PR. Elle ne décrit pas une installation déjà livrée.
Le plan lié ci-dessous fixe les unités et leurs preuves de sortie.

Le benchmark exploratoire accepte 45 livrables comparables sur deux tâches TypeScript.
Il ne démontre aucun avantage général de qualité.
Sur Codex, Void traite 19,72 fois les tokens de référence en tâche simple, et 8,59 fois en tâche complexe.
Chaque cellule Codex concernée contient une seule répétition ; 95 à 96 % des entrées sont en cache.
Ces ratios ne mesurent ni la facture ni le quota.
Une revue indépendante Void a toutefois découvert un défaut réel, reproduit puis corrigé.
Les hooks et intégrations natives étaient désactivés dans cette expérience.

## Décision

Le produit devient **void-harness**, version majeure **9.0**, avec les skills comme interface principale.
Le préfixe `void-` reste celui des skills. La distribution reste publique et MIT.

1. Installer les skills uniquement dans le projet : une copie dans `.agents/skills`,
   des liens symboliques depuis `.claude/skills`, les fichiers et liens committés,
   et un fichier de verrou pour figer leur version. Aucune installation globale supplémentaire.
2. Remplacer `init` et `doctor` par `void-setup`. Ce skill examine le dépôt,
   pose les questions utiles et propose la base plus les packs adaptés à la stack.
   Après accord, il écrit les instructions, la doctrine, les outils standards,
   le pre-commit Git, la CI et les hooks. Relancé, il complète sans écraser.
   Son mode de contrôle signale aussi les dépendances externes recommandées absentes.
3. Garder deux hooks d'agent : protection des secrets avant lecture ou écriture,
   et vérification de version au début d'une session Claude ou Codex.
   Chaque commande est courte et fixe, vers un script livré avec un skill.
   Aucun hook global. Les autres contrôles déterministes passent dans Git et la CI.
4. Borner la vérification de version à une fois par jour et deux secondes au total.
   Sans réseau, elle reste silencieuse. Elle ne tourne ni en CI, ni dans un worker
   autopilot, ni avec un arbre sale. Elle propose seulement une mise à jour.
   Après le oui de Folpe, l'agent lance `npx skills update`, vérifie puis committe.
5. Garder le merge automatique du produit Autopilot pour enchaîner les tickets.
   Un script testé, livré avec `void-autopilot`, remplace la règle CLI.
   Il exige une revue indépendante sur le SHA exact, les checks verts et aucun
   chemin protégé touché, puis appelle `gh pr merge --match-head-commit <sha>`.
   La cible d'environ 100 lignes guide la simplicité ; les protections priment sur ce nombre.
   Aucun réglage GitHub supplémentaire n'est requis. Les politiques existantes restent respectées.
6. Réduire les instructions au jugement utile et aux entrées de leurs outils.
   Les types, lints et tests portent les propriétés déterministes.
   Une preuve probabiliste reste un signal, jamais une gate.
7. Mesurer les comportements utiles du CLI, de mission-engine, harness-graph,
   self-host et des manifestes après disponibilité des remplacements.
   Déplacer chaque comportement utile et unique dans un script de skill avant de supprimer son ancien propriétaire.

La stabilité d'une commande est un objectif de distribution, pas une preuve
qu'un runtime approuvera définitivement un script modifié. Vérifier ce comportement
sur Claude et Codex pendant la phase de distribution ; conserver leurs permissions natives.

## Vocation et portée du remplacement

Cette décision remplace le choix de [CLI comme produit et npm comme canal principal](2026-07-21-public-mit-npx-supersedes-marketplace-only.md).
Elle remplace également la matérialisation dépendante du [tarball CLI](2026-07-24-local-runtime-assets--0eb524e6-9cc5-4ba1-898b-ab454c8ef2bc.md)
et l'[exclusion Git des skills dérivés](2026-08-04-derived-content-is-not-committed--f3e97601-5e6a-4896-a026-2d59096d32b1.md), pour les installations 9.x migrées.
Les installations 8.x gardent leurs garanties actuelles jusqu'à leur migration autorisée.

Elle amende la [vocation Machine/Cortex](2026-10-29-machine-execution-system-of-cortex--21424ca9-48ce-4b9e-a559-3d23d44481b4.md).
Le produit fournit des skills, spécialistes et scripts aux runtimes natifs ;
il n'impose plus un moteur CLI généraliste comme propriétaire de l'exécution.
Cortex garde intention, mémoire personnelle durable, priorités, autorisations et acceptation finale.
L'agent et son runtime exécutent le mandat avec les outils du harnais et retournent les preuves.
L'usage direct reste possible sous l'autorité de l'humain. Aucun second orchestrateur global n'est créé.
Aucun état de mission ni travail local n'est supprimé par ce changement de vocation.

## Transition et limites

La transition conserve un contrôle actif dans ce dépôt, qui consomme sa propre sortie.
Les remplacements secrets, Git et CI sont éprouvés avant le retrait des contrôles correspondants.
Les miroirs se régénèrent avec `pnpm derive` et `pnpm --filter ./packages/cli build:assets` tant qu'ils existent.

`void-migrate` sera temporaire : détection 8.x, aperçu des retraits et conservations,
accord explicite, nettoyage borné aux éléments possédés, puis appel à `void-setup`.
Chaque consommateur reçoit sa branche et sa PR après autorisation de Folpe.
Les hooks globaux hérités et fichiers divergents demandent une attribution vérifiée ; aucun nettoyage global aveugle.
Le skill disparaît après la dernière migration répertoriée.

Le renommage GitHub et `npm deprecate voidmachine` attendent chacun un accord au moment de l'action.
Aucune version de manifeste n'est modifiée à la main. Aucun paquet 9.0 n'est publié par cette ADR.
Les dépendances externes suivent la [décision de sourcing](2026-12-08-depend-on-external-skills--e253f763-7e78-42d7-908d-93379bcb1102.md).

## Conséquences et alternatives

Les outils standards remplacent leurs contrôles parallèles ; les changements de skills deviennent visibles dans Git.
Les mises à jour demandent des diffs lisibles, un verrou cohérent et la préservation des personnalisations.
Les liens symboliques, le verrou et l'activation réelle des deux runtimes exigent des tests de clone et de migration.
Le retrait du CLI peut perdre des comportements uniques : leur inventaire précède toute suppression.

Conserver le CLI comme distributeur principal a été écarté : il maintient deux surfaces de responsabilité.
Installer globalement et localement a été écarté : les priorités natives peuvent masquer la version du projet.
Tout supprimer immédiatement a été écarté : cela retirerait des protections avant preuve de leur remplacement.

## Coût de retour arrière

Avant migration, revenir aux commits antérieurs restaure la distribution 8.x.
Après migration, restaurer le verrou, les skills, les hooks et les configurations exige une migration inverse vérifiée.
La dépréciation npm et le renommage distant ont leurs conséquences propres ; leurs accords restent distincts.

## Exécution

Voir le [plan par unités](../plans/2026-12-08-void-harness-9-plan.md).
