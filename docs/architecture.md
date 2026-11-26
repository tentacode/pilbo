# Architecture

## Dossiers

```
.env / .env.dist        // variables locales (ex. APPLE_TEAM_ID, DEVICE_ID), .env non versionné
app.config.ts           // config Expo, lit .env et APP_VARIANT (dev : « Pilbo Dev », seed + onboarding sauté au 1er lancement ; prod : « Pilbo »)
assets/artwork/         // sources SVG générées de l'icône et du splash screen (make artwork)
e2e/                    // tests end to end Maestro (YAML)
modules/                // modules Expo locaux (natif), liés automatiquement (ex. crash-capture, voir docs/error_log.md)
source-maps/            // source maps Hermes des builds envoyés (make symbolicate), non versionné
src/
  app/                  // routes Expo Router uniquement
  config/               // configuration TypeScript de l'app
  design-system/
    tokens.ts           // couleurs, espacements, rayons, tailles, polices
    fonts.ts            // chargement des polices
    components/<Name>/  // composants génériques
    components/Illustration/  // pièces d'illustration SVG (pilules, traits)
    hooks/              // hooks génériques (ex. useReduceMotion, useAccessibilityFocusOnMount)
    utils/              // fonctions génériques (ex. playPressHaptic)
  domain/               // types métier et fonctions pures partagées (Med, Intake, compareMeds…)
  features/<feature>/   // une feature = un domaine fonctionnel, pas un écran
    <Feature>Screen.tsx       // points d'entrée à la racine
    <Feature>Screen.spec.tsx  // test à côté du fichier testé
    components/         // composants internes
    hooks/              // hooks React (ex. use<Feature>Data.ts)
    queries/            // requêtes SQLite
    store/              // store Zustand persisté (petits réglages d'UI uniquement)
    utils/              // fonctions pures (formatters.ts, sorters.ts…)
  shared/               // transverse : navigation, intégrations tierces…
    database/           // SQLite : schéma, migrations, seed (voir docs/database.md)
    error-handling/     // écran d'erreur générique, ErrorBoundary global
    error-log/          // journal d'erreurs local, fil d'actions, rapport par mail (voir docs/error_log.md)
    i18n/               // i18next : instance, traductions (locales/<langue>/<namespace>.json), formatage dates/heures
    storage/            // stockage sync (kv-store) partagé par les stores Zustand persistés
website/                // site vitrine (accueil, bêta, assistance, confidentialité), généré par build.mjs depuis src/ (gabarits, textes FR/EN dans src/locales/) vers dist/ : anglais à la racine, français sous fr/, déployé sur GitHub Pages, aperçu local avec make preview-github-pages
```

## Règles

| Dossier          | Peut importer                                                 | Ne doit pas importer   |
| ---------------- | ------------------------------------------------------------- | ---------------------- |
| `app/`           | `features/`, `shared/`, `design-system/`                      | —                      |
| `features/`      | `design-system/`, `domain/`, `shared/`, une autre feature (*) | `app/`                 |
| `shared/`        | `design-system/`, `domain/`                                   | `features/`            |
| `design-system/` | `domain/` (types seulement)                                   | `features/`, `shared/` |
| `domain/`        | rien (types et fonctions pures)                               | tout le reste          |

(*) Quand c'est raisonnable (ex. réutiliser un composant ou une requête du pilulier).

- **`app/`** : aucun écran écrit ici. Une route réexporte l'écran de la feature :
  `export { PillboxScreen as default } from "@/features/pillbox/PillboxScreen";`
- **`design-system/`** : générique, sans logique métier, sans texte en dur.
- **`domain/`** : types métier et fonctions pures utilisées par plusieurs features (ex. `formatIntakeTime`, `sortIntakeMeds`), testées à côté (`intake.spec.ts`).
- **`features/`** : logique et écrans d'un domaine. Un composant utilisé par une seule feature reste dans la feature.
- **Navigation** : barre d'onglets sur mesure. `design-system/components/TabBar` (visuel) + `shared/navigation/NavigationTabBar` (branchement Expo Router).
  - Un écran secondaire d'un onglet est empilé dans l'onglet (barre d'onglets visible, glissement retour iOS) : `(tabs)/today/calendar`, `(tabs)/meds/[medId]`.
  - Les formulaires et le détail d’un jour passé sont des modales par-dessus (`presentation: "modal"` dans `app/_layout.tsx`) : `intake`, `intake-log`, `med`, `med-appearance`, `med-log`, `stock`, `sound` (choix du son depuis les réglages, paramètre `kind`), `day/[date]`. Les écrans secondaires d'une modale y sont empilés (ex. `intake/med-picker`, `intake/sound`).
- **Features** : `today` (Aujourd'hui, jours passés, prises libres `med_log`), `calendar`, `pillbox` (prises et écrans médicament / apparence partagés), `meds` (onglet Médicaments : liste, fiche, archivage), `stocks` (écran de stock, prévisions, alertes), `settings`, `onboarding`, `notifications`.

## Données

Détails : [`docs/database.md`](database.md).

- Les requêtes vivent dans la feature qui possède la donnée (ex. les prises appartiennent au pilulier : `features/pillbox/queries/getAllIntakes.ts`).
- La base est passée en paramètre des requêtes (`getAllIntakes(database)`) : testable avec une base en mémoire.
- Un écran lit ses données via un hook de la feature (`hooks/usePillboxData.ts`) : lecture synchrone, relue quand l'onglet reprend le focus (`useFocusEffect`).
- Tri en SQL (`ORDER BY`) quand il est simple. Tri alphanumérique (« 50 mg » avant « 100 mg ») dans une fonction pure (`utils/sorters.ts`), appelée par le hook.
- Données persistées : SQLite uniquement, jamais dans un state global.
- Calculs qui dépendent de l'heure (ex. prise en retard) : fonctions pures dans `utils/`, avec `now: Date` en paramètre (testées avec une heure fixée).
- Hors écran (ex. point sur l'onglet « Aujourd'hui ») : relecture à chaque écriture en base via `subscribeToDatabaseChanges` (`shared/database/database.ts`).
- Rafraîchissement à la minute : `features/today/hooks/useCurrentMinute.ts` (minute suivante + retour au premier plan). Les états sont recalculés en mémoire (`useMemo`), sans relire la base.

## Conventions de fichiers

- Dossiers en kebab-case quand le nom a plusieurs mots (ex. `shared/error-handling/`).
- Racine d'une feature (ou d'un module de `shared/`) : uniquement les points d'entrée (écrans `*Screen.tsx`, cœur du module).
- Le reste est rangé par type, même pour un seul fichier : `components/`, `hooks/`, `queries/`, `utils/`.

- Un composant par fichier : `<Name>.tsx` + `<Name>.styles.ts` (`StyleSheet.create`, ou `createThemedStyles` dès qu'il y a une couleur).
- Code propre à une plateforme : `<Name>.ios.tsx` et `<Name>.android.tsx` (jamais `Platform.OS`), plus un contrat `<Name>.d.ts` (types des props et signature exportée) que les deux implémentations importent et que TypeScript résout pour les appelants. Ex. `features/pillbox/components/IntakeTimeRow`.
- Logique et rendu séparés : formatage dans `utils/formatters.ts`, tri dans `utils/sorters.ts` (fonctions pures testées).
- Tests unitaires au même niveau que le fichier testé, suffixe `.spec.ts(x)` (ex. `src/features/pillbox/PillboxScreen.spec.tsx`).
- Imports absolus via `@/` (ex. `@/design-system/tokens`), relatifs dans un même dossier.
- Aucune valeur en dur dans les styles : toujours un token (`tokens.ts`).
- Couleurs : toujours selon le thème (clair ou sombre, choisi dans l'app ou par le système), sur iOS comme sur Android. Vérifié par ESLint (pas d'import de `colors`).
  - Styles : `createThemedStyles((themeColors) => ({...}))` (`design-system/utils/createThemedStyles.ts`) dans `<Name>.styles.ts`, qui exporte un hook (`useStyles()`, ou `use<Name>Styles()` s'il y en a plusieurs), et `createShadows(themeColors)` (`design-system/shadows`, par plateforme) pour les ombres.
  - Couleurs passées en props (`Icon`, SVG) : `const themeColors = useThemeColors()` (`design-system/hooks/useThemeColors.ts`).
  - Tables de constantes hors composant : nom de la couleur (`ColorName`, ex. `"successInk"`), résolu dans le composant (`themeColors[name]`).
- Polices : une famille par graisse (`fontFamily.regular`, `semiBold`, `bold`, `display`), pas de `fontWeight`.
- Textes : toujours via le composant `Text` du design system (`variant` + `tone`).

## Traductions (i18n)

Stack : i18next + react-i18next, extraction avec `i18next-cli` (`i18next.config.ts`). Français et anglais.

- **Clé = texte français** : `t("Valider la prise")`. Pas de séparateurs (`.` et `:` autorisés dans le texte).
- **Un namespace par feature** : `today`, `calendar`, `pillbox`, `meds`, `stocks`, `settings`, `onboarding`, `notifications`, et `common` (navigation, écrans d'erreur, textes partagés).
- **Fichiers** : `src/shared/i18n/locales/<fr|en>/<namespace>.json`. En FR la valeur est la clé (générée), sauf les pluriels.
- **Clés typées** : une clé inconnue est une erreur TypeScript (`src/shared/i18n/i18next.d.ts`).

### Ajouter un texte

1. Dans un composant : `const { t } = useTranslation("<namespace>")`, puis `t("Mon texte")`.
2. `make i18n-extract` : ajoute la clé dans les fichiers FR et EN.
3. Écrire la traduction dans `locales/en/<namespace>.json`.
4. `make tests` échoue si une traduction EN manque ou si une clé n'est plus utilisée.

### Règles

- **Texte hors composant** (constante de module, `formatters.ts`) : une fonction qui reçoit `t` en paramètre, typé `TFunction<"<namespace>">` **écrit tel quel** (pas d'alias de type, pas de record de fonctions) pour que l'extraction trouve le namespace. Ex. `formatDuration(t: TFunction<"today">, minutes)`.
- **Code hors React** (notifications) : `i18n.t("…", { ns: "notifications" })`.
- **Pluriels** : `t("{{count}} jours", { count })`, puis écrire le singulier dans `<clé>_one` (FR et EN). Ne pas nommer `count` une variable qui n'est pas un pluriel.
- **Dates** : `shared/i18n/formatters.ts` (`Intl.DateTimeFormat`), langue en paramètre via `useLanguage()`.
- **Heure** : `formatIntakeTime` (`shared/i18n/formatters.ts`) suit le réglage iOS 12 h / 24 h, quelle que soit la langue.
- **Langue** : `useAppLanguage()` (réglages) → `useI18nLanguageSync()` dans `app/_layout.tsx`. Langue initiale fixée avant le premier rendu (pas de flash).
- **Tests** : Jest tourne en FR. `renderInEnglish()` (`shared/i18n/testHelpers.ts`) ou `i18n.changeLanguage("en")` pour un test EN, la langue revient en FR après chaque test.

## Accessibilité

- Éléments interactifs : `accessibilityRole`, `accessibilityLabel`, `accessibilityState`.
- Titres : `accessibilityRole="header"`.
- Cibles tactiles ≥ 44 pt (`sizes.touchTarget`).
- Dynamic Type : pas de hauteur fixe sur un conteneur de texte (`minHeight`). Plafond (`maximumFontScale`) seulement si indispensable (libellés d'onglets).
- Contraste AA vérifié pour toutes les paires de couleurs des tokens.
- Petits écrans et Dynamic Type : quand une ligne ne tient pas, changer de disposition avec `useFitsInWidth` (mesure `onLayout`) plutôt que tasser ou déformer les éléments.

## Icône et splash screen

`scripts/generateArtwork.mjs` génère les sources SVG dans `assets/artwork/` et les PNG dans `assets/images/` :

- `icon.png` et `icon-dev.png` (« Pilbo Dev », bandeau « DEV », gélule centrée au-dessus du bandeau) : 1024×1024, sans transparence.
- `splash.png` et `splash-dark.png` : 1290×2796, affichés en plein écran (`enableFullScreenImage_legacy` + `resizeMode: "cover"` dans `app.config.ts`).
- Android :
  - icône adaptative : `adaptive-icon-background.png` (fond de pilules) et `adaptive-icon-foreground.png` / `adaptive-icon-foreground-dev.png` (gélule, bandeau « DEV » pour « Pilbo Dev », sur fond transparent), 1024×1024. Le lanceur découpe les calques selon sa propre forme : seul le cercle central (61 %) est toujours visible, la gélule et le bandeau doivent y tenir ;
  - `splash-icon.png` : gélule seule sur fond transparent. Depuis Android 12, le splash n'affiche qu'une icône centrée sur une couleur de fond (pas d'image plein écran), clés `android` du plugin `expo-splash-screen`.

Fond de petites pilules aléatoires (seed fixe) et grosse gélule centrée. Les réglages principaux (seed, couleurs de fond, couleurs et saturation de la gélule, saturation, densité et taille des pilules, séparément pour l'icône, l'icône adaptative et les splash) sont dans `assets/artwork/config.ts`, documentés clé par clé. Ce fichier est lu directement par Node (d'où le `package.json` `"type": "module"` à côté) et par `app.config.ts` pour les couleurs de fond du splash. Les réglages plus fins (opacités, contours, nuancier…) restent dans `SETTINGS` en tête du script. `qlmanage` rend toujours sur un fond opaque : les PNG transparents sont reconstitués à partir de deux rendus, sur noir et sur blanc. Régénérer avec `make artwork`.

Puis `npx expo prebuild --clean`.
