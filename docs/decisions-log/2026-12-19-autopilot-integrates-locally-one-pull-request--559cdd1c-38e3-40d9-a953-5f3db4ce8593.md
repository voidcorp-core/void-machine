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
5. Le verdict est lié au SHA jugé. Une nouvelle tête garde le verdict seulement si trois conditions tiennent :
   - `git patch-id --verbatim` est identique sur le diff complet entre la tête d'intégration et la tête du worker ;
   - les commits arrivés sur la branche d'intégration ne touchent aucun fichier du ticket ;
   - les vérifications sont vertes sur la nouvelle tête.
   Sinon, une nouvelle revue est requise.
6. Un ticket qui touche un chemin protégé ne s'intègre pas en local. La machinerie qui juge, la CI et la release en font partie. Le coordinateur ouvre une pull request pour ce ticket seul, et une personne la relit et la merge. Ce ticket ne compte pas comme intégré pour la frontière tant que sa pull request n'est pas mergée. Après ce merge, la branche d'intégration locale intègre la branche d'intégration du dépôt.
7. Le coordinateur avance la branche d'intégration en fast-forward, un ticket à la fois, par compare-and-swap de la ref (`git update-ref <ref> <head> <tip lue>`), sans worktree. Aucun merge distant. Un worker ne pousse rien : son worktree reçoit, en configuration propre au worktree, une URL de push qu'aucun transport ne sert. Une ref distante qui porte sa branche refuse l'intégration. Un hook pre-push aurait remplacé les hooks du projet dans ce worktree, et une empreinte de tout `refs/remotes` bougerait à chaque fetch.
8. Le dernier commit de chaque ticket intégré porte le trailer `Void-Ticket`. Un commit ne peut pas nommer sa propre revue : l'enregistrement d'intégration lie le ticket à la tête revue. La reprise reconstruit la frontière depuis l'historique de la branche d'intégration, sans relancer un worker en double. Le ticket passe en revue dans le tracker à son intégration, et à terminé au merge de la pull request finale.
9. À la fin, le coordinateur pousse la branche d'intégration et ouvre une seule pull request vers la branche d'intégration du dépôt. Elle liste les tickets et les reçus de revue.
10. L'autopilot ne merge jamais cette pull request. La CI décide, puis une personne ou la file de merge du dépôt.
11. Le consentement à la sélection autonome reste celui de `docs/AUTOPILOT-AUTHORITY.md` : un bloc `autopilot` avec `schemaVersion: 3` et un booléen `enabled`. Il ne donne plus aucun droit de merge.

Cette décision prend effet quand P6.7 arrive sur develop. Jusque-là, le code, `AGENTS.md` et `docs/AUTOPILOT-AUTHORITY.md` restent en vigueur. P6.7 les réécrit dans la même unité et retire `merge-hold.json`.

Disparaissent : `autopilot merge`, `arm`, `disarm`, `merges --by-human` et `--automatic`, le hold, `update-branch`, la lecture des checks de la base et la règle de la branche qui déploie.
Les deux contrôles de l'audit sur les checks distants deviennent sans objet ; la CI de la pull request finale les porte.

## Risque résiduel accepté

Un worker désobéissant, sur la machine du propriétaire, pourrait écrire un faux verdict local.
Ses bornes : le lien au SHA et au patch-id verbatim, les chemins protégés relus par une personne, l'empreinte de l'état Git partagé, la CI et le merge humain ou en file de la pull request finale, et la promotion humaine vers la branche qui déploie.

La pull request finale est plus grosse qu'une pull request par ticket.
Chaque ticket qu'elle contient a déjà sa revue indépendante ; la personne juge la fonctionnalité. Les hunks protégés n'y arrivent pas sans relecture humaine, par le point 6.
Un échec de CI arrive plus tard ; il se corrige sur la branche d'intégration, avec `void-debug`.
Le compte de tickets bloqués du tracker baisse seulement à la fermeture ; le coordinateur calcule donc la frontière depuis les tickets déjà intégrés en local.

## Alternatives écartées

- Merge distant sur verdict local, avec les trois contrôles de l'audit : coût de maintenance élevé, aucun gain mesuré, contraire à la pratique des outils de référence.
- Auto-merge natif de GitHub armé par l'agent : exige des réglages GitHub côté consommateur ; sans protection de branche, il merge sans aucun check.
- Une pull request par ticket, mergée par une personne : la personne devient le goulot pour chaque ticket.

## Coût de retour arrière

Moyen. Rétablir le merge distant demande de recréer les commandes retirées et leurs tests.
La revue liée au SHA, le worktree par ticket et l'empreinte de l'état Git partagé restent ; ils servent aux deux modèles.
