# Fusion de la planification et de la revue des migrations

Mandat : [plan v9, P4.2](../2026-12-08-void-harness-9-plan.md#phase-4--agents).
`data-migration-engineer` passe de v1 à v2 et absorbe `migration-planner`.
Le catalogue intermédiaire compte 18 agents : 15 contrats YAML et trois Markdown.
Les autres fusions restent hors périmètre.

## Responsabilités conservées

Le recouvrement compare les obligations écrites, jamais une absence d’usage.
Il est fort sur la mécanique des migrations, faible sur la production du plan.

| Groupe | Recouvrement | Obligation dans data-migration-engineer v2 |
|---|---|---|
| Expand/migrate/contract, compatibilité mixte | Fort | Ordre explicite et coexistence avec la version précédente |
| Backfill, verrous, rollback | Fort | Lots bornés, idempotents, reprenables ; exposition et retour arrière |
| Production du plan | Unique au planner | Étapes ordonnées, livrables seules, gate et rollback par étape |
| API et configuration partagée | Unique au planner | Transition des consommateurs sans redessiner le contrat |
| Irréversible et observation | Plus précis chez le planner | Retrait séparé en dernier, après observation justifiée |
| Intégrité, échelle, télémétrie, récupération | Unique au reviewer | Preuves réelles après changement, proportionnées au risque |

Le contrat réunit la séquence de transition et son contrôle dans un seul propriétaire.
La provenance retirée reste dans `data-migration-engineer.source` et les audits historiques.
Les décisions, contrats historiques et complétions déjà acceptées restent inchangés.

## Plan, applicabilité et limites

Avant changement, le rôle lit l’état actuel et les consommateurs, puis produit ou revoit le plan.
L’absence du plan demandé ne bloque pas sa création. Les faits nécessaires restent exigibles.
Un contexte borné peut porter l’état actuel avant tout diff d’implémentation.
Le résultat conserve le schéma existant : une entrée consultative par étape, dans `findings`.
Chaque `recommendation` contient ordre, compatibilité, rollback, gate et risque résiduel, dans sa limite de 1000 caractères.
Ces entrées sont des recommandations de plan, pas des défauts ni des preuves d’exécution.
Les défauts réels restent distincts et gardent leur gravité réelle.
Les preuves d’exécution sont attendues après implémentation, jamais pour créer un premier plan.
Le coordinateur conserve le résultat et le relie au mandat. Aucun schéma générique n’est ajouté.
Une évolution additive triviale peut avoir une seule étape motivée.

Après changement, le rôle compare diff, contrats, plan et preuves d’exécution.
Une vérification prévue ne devient jamais une observation de production.
Lecture seule et contexte neuf restent obligatoires ; aucune écriture ni exécution SQL/code/tests.
Domaine, conception API, runtime et sécurité conservent leurs propriétaires.
Les signaux `migration` et `profile-sql` restent valables aux deux étapes, sans double sélection.
Le signal `migration` suffit pour une transition API/configuration non SQL.
Aucun nouveau panel ou gate général n’est ajouté.

## Livraison et compatibilité

Les générateurs existants produisent les projections Claude et Codex depuis le YAML.
La fixture `data-migration-engineer-v1.yaml` conserve exactement le contrat antérieur.
Une complétion v1 ne satisfait pas v2 ; une complétion v2 ne satisfait pas v1.
Aucune preuve historique n’est rebaptisée ou migrée silencieusement.

Les tests existants couvrent le corpus SQL/non SQL aux deux étapes, la projection et la version.
Les adaptateurs réels couvrent le retrait possédé intact et la copie modifiée préservée et signalée.
Une copie non possédée reste intacte ; un échec transactionnel restaure fichiers, reçu et voisin privé.
Ces tests prouvent routage, livraison et propriété. Ils ne prouvent pas le jugement transféré.
Les invocations natives bornées et la revue indépendante relèvent du coordinateur.
