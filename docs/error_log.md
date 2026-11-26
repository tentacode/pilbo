# Journal d'erreurs

Les erreurs et un fil d'actions sont gardés sur le téléphone, sans donnée de santé. Rien ne part sans la personne : elle envoie elle-même le rapport par mail (ou par le menu « Partager »). Spec : `specs/41_error_log.md`.

## Fonctionnement

Code : `src/shared/error-log/` (installé par `setUpErrorLog.ts`, premier import de `index.ts`) et le module natif `modules/crash-capture/`.

### Stockage

`expo-sqlite/kv-store` en écriture synchrone (clés `error-log.*`), pas de table SQLite : le journal marche avant les migrations et même si elles échouent.

- `error-log.entries` : 20 entrées au maximum, les plus anciennes supprimées.
- `error-log.breadcrumbs` : fil d'actions, 30 événements au maximum.
- `error-log.session` : `running` (avec le début de session) ou `closed`.
- `error-log.pending-exit-dialog` : dialogue « fermeture inattendue » à proposer.

### Types d'entrée

| Type              | Origine                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| `render`          | `ErrorBoundary` (erreur pendant l'affichage d'un écran)                                                             |
| `fatal`           | `ErrorUtils.setGlobalHandler`, erreur fatale : `ErrorScreen` remplace l'app (`FatalErrorGate`) au lieu de la fermer |
| `non-fatal`       | `ErrorUtils.setGlobalHandler`, erreur non fatale, transmise ensuite au gestionnaire de React Native                 |
| `promise`         | Promesse rejetée sans `catch` (suivi des rejets de Hermes)                                                          |
| `unexpected-exit` | Session restée `running` au lancement suivant                                                                       |
| `native-crash`    | Android : exception Java/Kotlin non attrapée ou plantage natif                                                      |
| `anr`             | Android : l'app ne répondait plus                                                                                   |
| `low-memory`      | Android : app tuée au premier plan par manque de mémoire                                                            |

### Nettoyage des données de santé

`utils/sanitizeErrorText.ts`, appliqué au message, à la pile et à la trace native de chaque entrée :

- tout ce qui suit `params:` (paramètres des erreurs Drizzle) ;
- les chaînes entre guillemets, sauf les noms de tables et de colonnes du schéma Drizzle (`"med"`, `"name"`…) ;
- les valeurs après `VALUES` et `SET` (les `?` sont gardés) ;
- message tronqué à 300 caractères, pile à 4 000.

Les appuis sont des identifiants fixes en anglais (`addBreadcrumb("med-form:submit")`), les navigations des modèles de route (`/meds/[medId]`), jamais un texte saisi.

### Session et fermetures inattendues

- Premier plan : session `running` + événement `foreground`. Arrière-plan : `closed` + événement `background` (`hooks/useSessionTracking.ts`). Android peut tuer l'app en arrière-plan : ce n'est pas un plantage.
- Erreur fatale : session `closed`, pas d'`unexpected-exit` au lancement suivant.
- Au lancement, session restée `running` : entrée `unexpected-exit` avec le fil d'actions de la session, enrichie des infos natives Android, puis dialogue « Pilbo s'est fermée de façon inattendue » (une seule fois).
- Sans info native (iOS), l'heure exacte est inconnue : l'entrée prend l'heure du dernier événement du fil d'actions, et le message indique l'heure du relancement. La fermeture a eu lieu entre les deux.
- En Debug, un rechargement du JS (Metro) produit une fausse fermeture inattendue : c'est normal.

### Module natif `crash-capture`

Module Expo local, lié automatiquement (`modules/` est lu par l'autolinking). Nouveau code natif : un build est nécessaire, pas seulement Metro.

- Android :
  - `Thread.setDefaultUncaughtExceptionHandler`, installé au démarrage de l'app (`ApplicationLifecycleListener`) : écrit la trace dans `files/crash-capture-last-exception.txt`, puis laisse l'app planter comme avant.
  - `ActivityManager.getHistoricalProcessExitReasons` : raison de la dernière fermeture (plantage, plantage natif, ANR, manque de mémoire…), trace système pour les ANR et les plantages natifs (parties lisibles du tombstone). La date de la dernière fermeture traitée est gardée dans les `SharedPreferences` pour ne pas la compter deux fois.
  - Une fermeture demandée par la personne (`user-requested` : app balayée des apps récentes, `user-stopped` : arrêt forcé dans les paramètres) n'est pas un plantage : ni entrée, ni dialogue, même si la session était `running`.
  - Une raison `crash`, `crash-native` ou `anr` est enregistrée même si la session était fermée (plantage en arrière-plan), sans dialogue.
- iOS : seulement `simulateUnexpectedExit()` (MetricKit hors périmètre).

### Simuler (section debug)

Réglages, 10 taps sur « Version », section Debug, « Simuler une erreur » : erreur d'affichage, erreur dans un bouton, erreur non fatale, promesse rejetée, fermeture inattendue. Chaque simulation ajoute un événement `debug:simulate-<cas>` au fil d'actions, pour la distinguer d'une vraie erreur. « Effacer le rapport » vide le journal et le fil d'actions.

## Lire un rapport reçu

- Objet : `Rapport d'erreur Pilbo <version> (<build>)`.
- En haut, la description de la personne, puis le rapport technique :
  - `App` (version, build, variante), `Device` (système, modèle), `Route` (écran au moment de l'envoi), `Entries` (nombre d'entrées) ;
  - `== Last error ==` : date, type, écran, message, `Stack`, `Native reason` / `Native trace` (Android), `Breadcrumbs` (heure UTC, type, nom) ;
  - `== Older errors ==` : une ligne par entrée plus ancienne.
- Sans entrée (« J'ai trouvé un bug » sans erreur) : contexte et fil d'actions courant.
- Corps plafonné à `MAXIMUM_REPORT_LENGTH` (`utils/formatErrorReport.ts`) : la pile est tronquée en premier, puis les lignes anciennes.

## Analyser un rapport avec Claude

Dans Claude Code : `/bug-report` suivi du texte complet du mail. Claude retrouve la source map du build, symbolique la pile, cherche la cause dans le code et propose des pistes de correction (sans rien modifier). Skill : `.claude/skills/bug-report/SKILL.md`.

## Symboliquer une pile

En Release, la pile JS est minifiée (`index.android.bundle:1:12345`). `make testflight`, `make android-bundle` et `make android-beta` archivent la source map Hermes de chaque build dans `source-maps/<plateforme>-<version>-<build>.map` (non versionné : à garder de côté, sans elle la pile de ce build ne peut plus être lue). Le build échoue si la map est introuvable.

1. Copier la pile du rapport (lignes sous `Stack:`) dans un fichier, ex. `stack.txt`.
2. Lancer, avec la version et le build de l'objet du mail :

```sh
make symbolicate FILE=stack.txt PLATFORM=android VERSION=1.0.0 BUILD=12
make symbolicate FILE=stack.txt MAP=source-maps/ios-1.0.0-12.map
```

`make android-build-release` et `make build-release` n'archivent pas de map : leurs piles ne peuvent pas être symboliquées.
