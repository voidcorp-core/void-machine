---
id: "adr:aced1936-8a47-4433-a349-1506a333e1f2"
title: "La revue stricte ajoute le modèle de l'autre runtime comme second relecteur"
createdAt: "2026-12-20"
status: accepted
deciders: [Folpe, Claude]
---

# La revue stricte ajoute le modèle de l'autre runtime comme second relecteur

## Contexte

L'audit du 2026-12-19 cite la mesure de gstack `/review` : 78,9 % des bugs plantés trouvés
contre 42,2 % avec un prompt simple, et +14,4 points avec un second modèle. `void-code-review`
citait `codex review` comme option, sans règle d'usage. Le harness tourne sur Claude Code et
sur Codex. Aucune API facturée n'est permise : chaque runtime tourne sur l'abonnement de Folpe.

## Décision

1. En mode strict, un second modèle relit le même head, en lecture seule, dans le même
   worktree : Codex (`codex exec --sandbox read-only -C <worktree>`) depuis Claude Code,
   Claude Code (`claude -p --permission-mode plan`) depuis Codex. Il tourne sur la connexion
   par abonnement, sans variable de clé API dans son environnement : `ANTHROPIC_API_KEY` ou
   `CODEX_API_KEY` passeraient avant l'abonnement. `claude --bare` est écarté : il saute les
   hooks mais exige une clé API. Le plan mode bloque les écritures du modèle, pas les hooks :
   un `git status` propre avant et après protège le sujet de la revue, pas l'état local ignoré
   comme le journal d'événements, qui change à chaque session.
2. Le mode strict couvre la dernière passe avant une PR vers `develop`, `main` ou une branche
   de release, et tout diff qui touche la sécurité, une migration ou un chemin protégé. Sous
   `void-autopilot`, seulement ce second cas.
3. Ses blockers passent la même barre de preuve, dans le même tour de revue. Si l'autre runtime
   manque, la revue note la limite et ne bloque pas.

## Alternatives écartées

- Second modèle à chaque revue : coût en quota et en temps sur chaque itération et chaque
  ticket de l'autopilot, pour un gain mesuré seulement sur la revue finale.
- Codex seul, quel que soit le runtime : depuis Codex, ce n'est plus un second modèle.
- Second modèle bloquant s'il manque : une machine sans l'autre CLI ne pourrait plus livrer.

## Coût d'un retour arrière

Faible : une section de `void-code-review`. Aucune donnée ni contrat d'exécution ne change.
