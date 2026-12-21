---
id: "adr:d27ece75-41ea-4e51-85ff-499acc3093ee"
title: "Le modèle ne lance jamais seul la boucle ni l'installation"
createdAt: "2026-12-20"
status: accepted
deciders: [Folpe, Claude]
amends:
  - "adr:31ca9a60-43aa-4dd1-800e-766030e3a15e"
---

# Le modèle ne lance jamais seul la boucle ni l'installation

## Contexte

`adr:31ca9a60` a retiré `disable-model-invocation`, car ce champ ne marchait que sur Claude Code
et le validateur officiel le refuse. Deux faits ont changé depuis :

- Codex lit `agents/openai.yaml`. Avec `policy.allow_implicit_invocation: false`, il ne choisit
  plus le skill seul ; `$nom` reste possible. Depuis la 0.176, sa liste ne montre que le nom et
  l'emplacement de chaque skill.
- Claude Code place le nom et la description de chaque skill dans une liste limitée à 1 % de la
  fenêtre de contexte, partagée avec les autres plugins. Au-delà, il retire les descriptions des
  skills les moins utilisés. Notre liste visible pesait environ 11 985 caractères (base et packs).

Sources : https://code.claude.com/docs/en/skills, https://developers.openai.com/codex/skills,
https://agentskills.io/specification (consultées le 2026-12-20).

## Décision

1. Un skill que le modèle ne doit jamais lancer seul déclare les deux réglages ensemble :
   `disable-model-invocation: true` dans `SKILL.md` pour Claude, et
   `policy.allow_implicit_invocation: false` dans `agents/openai.yaml` pour Codex. Un test refuse
   l'un sans l'autre.
2. Le critère est le risque d'un lancement autonome, pas l'habitude d'un appel humain. Concernés :
   `void-autopilot` (une boucle sur le backlog), `void-setup` (écrit l'installation) et
   `void-doctor` (dont le retrait est prévu en P6.11). `void-retrospective` et `void-make-pdf` restent visibles : une
   demande en langage naturel doit les déclencher. `void-checkpoint` reste visible, car
   `void-autopilot` le compose, et un skill masqué ne peut plus être appelé par le modèle.
3. `anti-bloat-check` plafonne la liste visible (nom et description, base et packs) à
   11 400 caractères. Le plafond ne monte jamais ; chaque unité qui réduit le catalogue le baisse.
   Cible après les réécritures 9.0 : 6 000.
4. Le nom porte seul le déclenchement sur Codex, puisqu'il n'y voit que lui. La description dit
   d'abord quand utiliser le skill, puisque Claude peut la retirer.
5. L'évaluation de déclenchement demande des exécutions de modèle. Elle passe à P6.R8, qui mesure.

## Conséquences

Positives :

- Le modèle ne peut plus démarrer une boucle de livraison ni une installation sans demande.
- La liste visible passe d'environ 11 985 à 11 318 caractères, et ne peut plus grossir sans décision.

Négatives :

- Trois `SKILL.md` portent un champ hors spécification et échouent au validateur officiel. Ces
  skills supposent un dépôt Git et le harness ; ils ne visent pas l'export.
- Un skill masqué ne peut être composé par un autre. Vérifié : aucun skill n'appelle ces trois-là,
  ils ne sont que cités.
