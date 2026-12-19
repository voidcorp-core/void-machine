---
id: "adr:559cdd1c-38e3-40d9-a953-5f3db4ce8593"
title: "L'autopilot intègre en local et ouvre une seule pull request"
createdAt: "2026-12-19"
status: accepted
deciders: [Folpe]
supersedes:
  - "adr:6660e476-77c4-420b-801d-00f941c9395e"
---

# L'autopilot intègre en local et ouvre une seule pull request

## Contexte

`adr:6660e476-77c4-420b-801d-00f941c9395e` donne à l'autopilot un merge distant sur un verdict local lié au SHA.
Ce mode porte une grande part du code de l'autopilot : hold humain, arm et disarm, file de merge, mise à jour de branche, lecture des checks, branche qui déploie et plancher de chemins protégés.
L'audit du 2026-12-19 y ajoutait trois contrôles : head sans check, base rouge ou en attente, hunks qui affaiblissent une preuve.

Les outils de référence ne donnent pas à un agent le droit de merger à distance sur son propre verdict.
L'agent de code de Copilot ne peut ni approuver ni merger, et son initiateur ne compte pas comme relecteur.
Codex propose des pull requests et laisse l'intégration à une revue humaine.
Le skill `land-and-deploy` de gstack merge seulement avec l'accord humain sur le SHA exact, et refuse d'armer l'auto-merge ou une file.
Le skill `implement-spec` de Matt Pocock intègre les tickets en fast-forward local sur une branche d'intégration, puis ouvre au plus une pull request.
La valeur mesurée est dans la revue indépendante : 78,9 % des bugs plantés trouvés par le panel de gstack, contre 42,2 % sans lui. Aucune mesure ne montre un gain du merge autonome.

Principe de Folpe, 2026-12-19 : le harness aide au code et ne le freine pas ; il garantit une qualité d'équipe senior sans complexifier le fonctionnement.

## Décision

1. L'autopilot travaille sur une branche d'intégration locale, créée depuis la branche d'intégration du dépôt.
2. Chaque worker part de la tête de cette branche, exécute `void-implement` dans son worktree et reste commit-only.
3. Avant l'intégration d'un ticket, le worker merge la tête courante de la branche d'intégration dans sa branche et relance ses vérifications.
4. Un relecteur indépendant, en contexte neuf et en lecture seule, juge le diff exact entre la tête d'intégration et la tête du worker. La collecte lui liste les hunks qui affaiblissent une preuve.
5. Le verdict est lié au SHA jugé. Il reste valable pour une nouvelle tête seulement si le diff à intégrer garde le même patch-id.
6. Le coordinateur avance la branche d'intégration en `git merge --ff-only`, un ticket à la fois. Aucun push de worker, aucun merge distant.
7. À la fin, le coordinateur pousse la branche d'intégration et ouvre une seule pull request vers la branche d'intégration du dépôt. Elle liste les tickets, les reçus de revue et les chemins protégés touchés.
8. L'autopilot ne merge jamais cette pull request. La CI décide, puis une personne ou la file de merge du dépôt.
9. Le consentement à la sélection autonome reste le bloc `autopilot` de `adr:938d6f52-228d-4013-ac65-f156090416a7`. Il ne donne plus aucun droit de merge.

Disparaissent : `autopilot merge`, `arm`, `disarm`, `merges --by-human` et `--automatic`, le hold, `update-branch`, la lecture des checks de la base et la règle de la branche qui déploie.
Les deux contrôles de l'audit sur les checks distants deviennent sans objet ; la CI de la pull request finale les porte.

## Risque résiduel accepté

La pull request finale est plus grosse qu'une pull request par ticket.
Chaque ticket qu'elle contient a déjà sa revue indépendante ; la personne juge la fonctionnalité, pas chaque ligne.
Un échec de CI arrive plus tard ; il se corrige sur la branche d'intégration, avec `void-debug`.
Le compte de tickets bloqués du tracker baisse seulement à la fermeture ; le coordinateur calcule donc la frontière depuis les tickets déjà intégrés en local.

## Alternatives écartées

- Merge distant sur verdict local, avec les trois contrôles de l'audit : coût de maintenance élevé, aucun gain mesuré, contraire à la pratique des outils de référence.
- Auto-merge natif de GitHub armé par l'agent : exige des réglages GitHub côté consommateur ; sans protection de branche, il merge sans aucun check.
- Une pull request par ticket, mergée par une personne : la personne devient le goulot pour chaque ticket.

## Coût de retour arrière

Moyen. Rétablir le merge distant demande de recréer les commandes retirées et leurs tests.
La revue liée au SHA, le worktree par ticket et l'empreinte de l'état Git partagé restent ; ils servent aux deux modèles.
