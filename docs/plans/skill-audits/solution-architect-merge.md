# Fusion des revues d’architecture, de domaine et de types

Mandat : [plan v9, P4.1](../2026-12-08-void-harness-9-plan.md#phase-4--agents).
La fusion garde `solution-architect`, passe son contrat de v2 à v3 et retire deux rôles.
Le catalogue intermédiaire compte 19 agents : 15 contrats YAML et quatre Markdown.
Les autres fusions et la réduction générale de `void-implement` restent hors périmètre.

## Responsabilités conservées

Le recouvrement porte sur les responsabilités écrites, jamais sur une absence d’usage.
Il est partiel : frontières et valeurs se recoupent, plusieurs obligations restent uniques.

| Groupe | Recouvrement | Obligation dans solution-architect v3 |
|---|---|---|
| Frontières, dépendances, propriété des données | Fort avec contextes et types aux frontières | Identifier propriétaire et direction autorisée |
| Compromis, réversibilité, adéquation opérationnelle | Unique au rôle solution | Relier compromis et correction aux faits du dépôt |
| Langage, contextes bornés, traductions | Frontières partagées ; langage et traduction uniques | Préserver le vocabulaire du domaine concerné |
| Agrégats, cohérence, invariants, valeurs | Partagé avec états et valeurs des types | Examiner l’invariant porté par chaque frontière |
| États invalides, unions, exhaustivité | Unique comme examen des types et usages | Montrer l’état représentable et une forme plus sûre |
| Primitives, formes larges, absence | Valeurs partagées ; défauts précis uniques | Montrer confusion, optionnalité excessive ou absence ambiguë |
| Séparation transport, stockage, domaine | Fort entre domaine et types | Localiser la traduction manquante |

Le contrat rassemble ces groupes autour de la cohérence des frontières et des modèles.
Il évite trois descriptions complètes juxtaposées et trois revues du même invariant.
La provenance des rôles retirés reste dans `solution-architect.source` et les audits historiques.

## Applicabilité et limites

Les signaux `architecture`, `profile-monorepo` et `domain-design` sélectionnent le même rôle.
Les étapes avant et après implémentation restent disponibles sans doublon de dispatch.
Le contexte métier est demandé seulement pour une question métier applicable.
Le rôle examine les déclarations et leurs usages sans imposer des types brandés systématiques.
Un blocage exige fichier, ligne, conséquence concrète et correction minimale.
Une préférence reste consultative. Le rôle conserve lecture seule et contexte neuf.
Sécurité, qualité des tests, produit, visuel et correction d’exécution gardent leurs propriétaires.
Aucun panel, gate général, alias historique ou migration de version n’est ajouté.

## Livraison et compatibilité

Les générateurs existants produisent les agents Claude et Codex depuis le contrat YAML.
Les anciens noms quittent les sources actives et les livraisons générées.
Les plans, décisions et résultats historiques restent inchangés.
La fixture `solution-architect-v2.yaml` reste historique ; `domain-architect-v1.yaml` conserve le contrat retiré exact.
Une complétion v2 ou domain-v1 ne satisfait pas solution-v3. Une complétion v3 ne satisfait pas v2.
La garde existante refuse une invocation incompatible et conserve une entrée historique non applicable.
La migration visuelle existante garde ses scénarios propres.

Le corpus indépendant de routage ajoute les trois signaux aux deux étapes et leur combinaison.
Les adaptateurs réels vérifient retrait possédé intact, copie modifiée préservée et signalée, et copie non possédée conservée.
Une faute transactionnelle après les retraits restaure anciens fichiers, reçu et voisin privé.
Ces tests prouvent routage, projection, compatibilité et propriété ; ils ne prouvent pas le jugement.
Le coordinateur recueille séparément les invocations natives utiles et la revue indépendante.
