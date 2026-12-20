---
id: "adr:564003c3-cbd3-4a05-8d74-4c43acbe16b8"
title: "La délégation passe aux agents natifs, sans void-orchestrate ni événements publiés"
createdAt: "2026-12-20"
status: accepted
deciders: [Folpe, Claude]
supersedes:
  - "adr:01e74e6d-71af-46f5-820a-f927e32bcece"
---

# La délégation passe aux agents natifs, sans void-orchestrate ni événements publiés

## Contexte

`void-orchestrate` (12,8 Ko) portait deux choses : des règles de délégation, composées par
huit skills, et la publication des événements de workers par `void-machine agents record`
dans le journal de mission (`adr:01e74e6d`). Claude Code et Codex délèguent nativement.
Les leaders n'ont pas de skill de délégation séparé : Matt Pocock met trois lignes dans
`implement-spec`, gstack les met dans sa boucle. La 9.0 retire le CLI, mission-engine et le
hook `herdr-metadata` (P6.11). Le seul lecteur trouvé des événements est le plugin Herdr
`folpe.cockpit`, qui affiche une ligne « mission » ; le reste du cockpit lit Herdr et Git.

## Décision

1. `void-orchestrate` est retiré. Ses règles utiles tiennent dans une section courte de
   `void-implement` : qui écrit, le brief, la collecte, et le cycle de revue borné.
   `void-autopilot` et les autres skills délèguent à des agents natifs selon ces règles.
2. Les skills ne publient plus d'événements de workers. Les commandes `agents` lisent encore
   les anciens journaux jusqu'à P6.11.
3. `void-implement` ne pilote plus la commande `mission`.
4. Folpe accepte de perdre la ligne « mission » de son cockpit (2026-12-20).

## Conséquences

Positives :

- Un skill de moins dans le catalogue et dans la liste du modèle ; `void-implement` passe de
  27,5 Ko à 22,9 Ko.
- Plus aucune instruction ne dépend d'un CLI que la 9.0 retire.

Négatives :

- Un affichage qui voudrait suivre les workers doit lire Git et le runtime.
- Le choix du modèle d'un agent n'a plus de table détaillée ; la règle tient en une phrase :
  le choix explicite de l'utilisateur gagne, un relecteur ou un jugement de sécurité n'est
  jamais déclassé pour le coût.
