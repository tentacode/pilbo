# Inventaire de Pilbo pour construire Trodo

Spec : `specs/46_inventaire_pour_trodo.md`.

## Contexte

Trodo sera construite à partir de zéro, brique par brique, avec Pilbo comme référence en lecture seule. Ce plan produit l'inventaire de Pilbo (features, configurations, pièges, cas limites) dans le repo Trodo, avant toute ligne de code Trodo.

Aucun fichier de Pilbo n'est modifié en dehors de cette spec et de ce plan. Lecture seule de git (`log`, `show`, `diff`).

## Étapes

### 1. Collecte

- [x] Configuration et docs : `CLAUDE.md`, `README.md`, `docs/*`, `app.config.ts`, `package.json`, `Makefile`, `tsconfig`, ESLint, Prettier, Jest, `plugins/`, `patches/`, `fastlane/`, `.github/workflows/`, `website/`, `scripts/`, mémoire de Claude.
- [x] Tri des specs et plans : liste des specs retenues et écartées, une ligne de justification chacune.
- [x] Specs et plans retenus : cas limites, étapes ajoutées ou modifiées en cours de plan, décisions et leur raison.
- [x] Commits 🐛 : lecture du diff de chacun, cause, classement « socle » ou « métier » (avec leçon généralisable si besoin).
- [x] Croisement `CLAUDE.md` : origine de chaque règle (spec, plan, commit) et applicabilité à Trodo (telle quelle, adaptée, non).

### 2. Rédaction de `trodo/docs/pilbo_reference.md`

- [x] En-tête : commit Pilbo de référence (hash et date), date de l'inventaire, liens vers les artefacts de design.
- [x] Fiches par brique (rôle, référence Pilbo, configuration, pièges et solutions, cas limites, pour Trodo, dépendances, origine). Fiches « publication » résumées.
- [x] Section « Décisions à fixer dès le premier jour ».
- [x] Plan de construction de Trodo : briques ordonnées, critères de fin, lien vers chaque fiche.
- [x] Annexes : specs retenues et écartées, commits 🐛 classés, croisement `CLAUDE.md`.
- [x] Procédure de mise à jour de l'inventaire.

### 3. Accès depuis Trodo

- [x] `trodo/CLAUDE.md` minimal : lien vers l'inventaire, consignes Pilbo (lecture seule, lire la fiche avant chaque brique), règles de base (français et code en anglais, aucune opération git, specs et plans à cases, « Tu valides ? », ton sans mention médicale, accessibilité).
- [x] `trodo/.claude/settings.json` : `"additionalDirectories": ["/Users/gabriel/Workspace/pilbo"]`.
- [x] Suppression de `trodo/docs/init_from_pilbo.md` (son contenu utile est repris dans l'inventaire).

### 4. Vérification

- [x] Chaque cas limite « déjà connu » de la spec apparaît dans au moins une fiche.
- [x] Chaque commit 🐛 et chaque spec retenue est cité dans au moins une fiche ou une annexe.
- [x] Tous les liens du document pointent vers des fichiers Pilbo existants.
- [ ] Relecture par toi, puis cases cochées.

## Hors périmètre

- Code Trodo, initialisation du repo Trodo, specs numérotées de Trodo.
- Toute modification du code, des docs ou du `CLAUDE.md` de Pilbo.
- `make tests` non nécessaire (aucun code Pilbo modifié).
