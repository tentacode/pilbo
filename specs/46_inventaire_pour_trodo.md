# Inventaire de Pilbo pour construire Trodo

Trodo (app pour boire de l'eau, repo `/Users/gabriel/Workspace/trodo`) est construite **à partir de zéro, brique par brique**, avec Pilbo comme référence en lecture seule. Avant toute ligne de code Trodo, on inventorie ce que Pilbo a appris : features, configurations, pièges et cas limites.

Cette spec ne modifie pas le code de Pilbo. Elle produit un document dans le repo Trodo.

## Livrable

- `trodo/docs/pilbo_reference.md`, lié depuis le `CLAUDE.md` de Trodo.
- `trodo/CLAUDE.md` minimal et `trodo/.claude/settings.json` (`additionalDirectories` vers Pilbo), voir « Décisions ».
- Il remplace `trodo/docs/init_from_pilbo.md` (approche « copie puis nettoyage », abandonnée).
- En tête du fichier : le commit Pilbo de référence (hash et date) et la date de l'inventaire.

## Approche retenue pour Trodo

- **Socle minimal** au départ (`create-expo-app`, TypeScript strict), puis une brique par spec.
- Chaque brique déjà faite dans Pilbo reprend **la solution de Pilbo** (fichiers, plugins, docs), adaptée, sans la redécouvrir.
- Rien n'entre dans Trodo sans être nécessaire : pas de nettoyage du métier de Pilbo.
- Pilbo est accessible depuis une session Trodo :
  - `"additionalDirectories": ["/Users/gabriel/Workspace/pilbo"]` dans `trodo/.claude/settings.json` (ou `/add-dir`) ;
  - consignes dans le `CLAUDE.md` de Trodo : « Pilbo est une référence en lecture seule, ne jamais modifier ses fichiers » et « avant une brique déjà faite dans Pilbo, lire sa fiche dans `docs/pilbo_reference.md` ».

## Sources à analyser

### 1. Configuration et docs

- `CLAUDE.md`, `README.md`, `docs/*`.
- `app.config.ts`, `package.json` (dont `buildFromSource`, scripts), `Makefile`, `tsconfig`, ESLint, Prettier, Jest.
- `plugins/`, `patches/`, `fastlane/`, `.github/workflows/`, `website/`, `scripts/`.
- Mémoire de Claude pour ce projet (ex. transformations Reanimated en Release).

### 2. Specs et plans (`specs/`, `plans/`)

- **Tri** : on garde les specs qui touchent une brique utile à Trodo (socle, design system, base, i18n, erreurs, notifications, onboarding, calendrier, réglages, accessibilité, builds, publication, site). On écarte le métier pur (médicaments, prises, stock, éditeur de pilules), sauf leçon généralisable.
- Pour chaque spec retenue :
  - les cas limites écrits dans la spec ;
  - les étapes ajoutées ou modifiées en cours de plan (signe d'un imprévu) ;
  - les décisions et leur raison.
- La liste des specs retenues et écartées figure dans le livrable, avec une ligne de justification.

### 3. Commits 🐛 (`:bug:`)

- Lire **le diff** de chaque commit, pas seulement le message, pour comprendre la cause.
- Classer chaque bug :
  - **piège du socle** : reporté dans la fiche de la brique ;
  - **bug métier Pilbo** : écarté, sauf leçon généralisable (ex. deux notifications qui s'annulent entre elles).
- Chaque piège retenu devient un cas limite à tester dans la fiche de sa brique.

### 4. Croisement avec `CLAUDE.md`

- Chaque règle ou contrainte de `CLAUDE.md` est reliée à son origine (spec, plan, commit).
- Pour chacune : s'applique à Trodo telle quelle, adaptée, ou pas du tout.

## Contenu du livrable

### Fiche par brique

Une fiche par brique (socle, variantes, design system, i18n, erreurs, base, stockage des réglages, navigation, onboarding, notifications, calendrier, réglages, accessibilité, builds iOS, builds Android, publication, site, tests e2e…) :

- **Rôle** : ce que fait la brique.
- **Référence Pilbo** : fichiers et docs à lire.
- **Configuration** : natif, plugins, Makefile, dépendances npm et versions.
- **Pièges et solutions**.
- **Cas limites à tester**.
- **Pour Trodo** : reprendre, adapter ou ignorer, et pourquoi.
- **Dépendances** : briques nécessaires avant celle-ci.
- **Origine** : specs, plans, commits ou règles de `CLAUDE.md` d'où viennent les infos.

### Décisions à fixer dès le premier jour

Ce qui coûte cher à changer plus tard, par exemple :

- bundle IDs définitifs (`com.tentacode.trodo`, `com.tentacode.trodo.dev`) ;
- base SQLite dans le conteneur App Group (futur widget) ;
- identifiants des canaux de notification Android ;
- keystore Android créé, rangé hors du repo et sauvegardé.

### Plan de construction de Trodo

- Liste ordonnée des briques, chacune avec ses critères de fin (`make tests` vert, vérification sur le simulateur) et un lien vers sa fiche.
- Ce plan sert de base aux futures specs numérotées de Trodo.

### Mise à jour

- Procédure pour rafraîchir l'inventaire : analyser le diff de Pilbo depuis le commit de référence, mettre à jour les fiches, changer le commit en tête.

## Cas limites déjà connus (point de départ)

À vérifier et compléter pendant l'analyse :

- **Dates** : changement de jour à minuit, heure d'été, changement de fuseau (série, jours atteints, rappels).
- **Notifications** : plafond iOS de 64, alarmes exactes et redémarrage Android, canaux figés à la création, mode silencieux, `timeSensitive`, rappels recalculés à l'ouverture.
- **Debug / Release** : animations Reanimated, permission `INTERNET` restée dans le manifeste, prebuild partagé entre variantes.
- **Stockage** : migrations jamais modifiées, conversion des données, flash au démarrage évité par le stockage synchrone.
- **Accessibilité** : Dynamic Type et taille de police jusqu'à 2,0×, réduction des animations, iPhone 12 mini, zones de 44 pt, contraste AA.
- **Signature** : nouveau bundle ID ou nouvel appareil (`xcodebuild … -allowProvisioningUpdates`), profils valables 1 an.

## Hors périmètre

- Écrire du code Trodo ou initialiser son repo.
- Modifier le code, les docs ou le `CLAUDE.md` de Pilbo.
- Écrire les specs numérotées de Trodo (elles viennent après, à partir du plan de construction).
- Le design de Trodo : il reste dans les artefacts (canevas https://claude.ai/artifact/DnW53fkBYyBiUqCx3ZWEhL, design system Pilbo https://claude.ai/artifact/Kd3Bbzmxkqv18bu7ZVVkKT). Le livrable y renvoie seulement.

## Décisions

- **`CLAUDE.md` de Trodo** : créé dans cette spec, en version minimale :
  - lien vers `docs/pilbo_reference.md` ;
  - consignes Pilbo (lecture seule, lire la fiche avant chaque brique) ;
  - règles de base reprises de Pilbo : français (code en anglais), aucune opération git, plans et cases à cocher, « Tu valides ? » avant tout changement, ton de l'app (sans mention médicale), accessibilité.
  - Il sera complété (stack, commandes, conventions) au fil des briques.
- **Briques « publication »** (fastlane, TestFlight, Play Console, site) : fiches résumées maintenant (pièges connus, décisions du premier jour, fichiers de référence). Le détail viendra au moment de la brique, par une mise à jour de l'inventaire.
