# Vidéo de démo des workflows

Une vidéo montre les principaux workflows de l'app : à droite, l'écran de l'app dans un cadre iPhone (comme sur le site), à gauche, une description de chaque workflow.

## Objectif

- Usage : (site / App Store / réseaux…) — À COMPLÉTER
- Durée cible — À COMPLÉTER
- Format (16:9, 9:16…) — À COMPLÉTER
- Langues (FR / EN) — À COMPLÉTER

## Scénario

Un seul flow Maestro enchaîne toutes les étapes, sans pause ni moment « awkward ».

| #   | Workflow      | Texte à gauche | Durée |
| --- | ------------- | -------------- | ----- |
| 1   | — À COMPLÉTER |                |       |

## Esthétique

- Fond, typo, couleurs (thème lavande ?) — À COMPLÉTER
- Cadre iPhone : celui du site — À CONFIRMER
- Transitions, animation du texte — À COMPLÉTER

## Fixtures démo

- Médicaments, prises, historique — À COMPLÉTER
- Chargement : (section debug / variable de build) — À TRANCHER

## Notification

- Moment du scénario, contenu, tap ou non — À COMPLÉTER
- Méthode : `xcrun simctl push` (prototype à valider : bannière, tap par Maestro, ouverture du bon onglet)

## Technique (proposé)

- Flow Maestro dédié dans `e2e/demo/`, hors `make test-e2e`.
- Enregistrement avec `xcrun simctl io <id> recordVideo`, barre d'état 9:41 (`xcrun simctl status_bar override`).
- Montage ffmpeg, commande `make demo-video`.

## Hors périmètre

- Android, voix off, musique — À CONFIRMER
