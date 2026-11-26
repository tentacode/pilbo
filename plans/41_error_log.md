# Spec 41 — Journal d'erreurs local

## Contexte

Enregistrer sur le téléphone les erreurs JS, les fermetures inattendues et les plantages natifs Android, avec un fil d'actions, puis laisser la personne envoyer elle-même un rapport par mail (sans donnée de santé). Spec et décisions : `specs/41_error_log.md`.

À lire avant de commencer : `CLAUDE.md`, `docs/architecture.md` (règles de dossiers, i18n, accessibilité), `docs/android_build.md`, `docs/make_a_beta.md`.

Fichiers existants concernés :

- `index.ts` (point d'entrée), `src/app/_layout.tsx` (racine, `ErrorBoundary` réexporté).
- `src/shared/error-handling/` (`ErrorBoundary.tsx`, `ErrorScreen.tsx`, `utils/contactSupport.ts`).
- `src/shared/mail/openMail.ts`, `src/shared/storage/synchronousStorage.ts` (kv-store synchrone, mocké dans `jest.setup.ts`).
- `src/features/settings/components/` : `FeedbackSection.tsx`, `FeedbackRow.tsx`, `DebugSection.tsx`, `SimulateErrorRow.tsx`, `VersionRow.tsx` (version et build via `expo-application`).
- `src/design-system/components/ActionSheet`, `Dialog`.
- `Makefile`, `fastlane/Fastfile` (lanes `ios beta`, `android bundle`, `android beta`), `.gitignore`.
- `website/src/pages/privacy.html`, `website/src/locales/fr.json` et `en.json` (clés `privacy.*`).

Nouveau module transverse : `src/shared/error-log/` (cœur à la racine, reste rangé en `utils/`, `hooks/`, `components/`). Textes dans le namespace `common` (ou `settings` pour les lignes des réglages).

## Étape 1 — Stockage du journal et du fil d'actions

- `src/shared/error-log/utils/errorLogStorage.ts` : lecture et écriture synchrones dans `expo-sqlite/kv-store` (via `synchronousStorage`), JSON, clés dédiées.
  - [x] Type `ErrorLogEntry` : `id`, `occurredAt` (ISO), `type` (`render` / `fatal` / `non-fatal` / `promise` / `unexpected-exit` / `native-crash` / `anr` / `low-memory`), `message`, `stack`, `route`, `context` (version, build, variante, système et version, modèle), `breadcrumbs`, `nativeDetails?` (raison et trace native rattachées à une `unexpected-exit`).
  - [x] `addErrorLogEntry`, `getErrorLogEntries` (plus récente d'abord), `clearErrorLog`. File limitée à 20, les plus anciennes supprimées.
  - [x] Lecture tolérante : JSON invalide → journal vide, sans planter.
- `src/shared/error-log/utils/breadcrumbs.ts` :
  - [x] Type `Breadcrumb` : `at` (ISO), `kind` (`navigation` / `press` / `foreground` / `background`), `name` (modèle de route ou identifiant fixe).
  - [x] `addBreadcrumb(name)` (appui) et fonctions internes pour les autres types, écriture synchrone à chaque événement, file limitée à 30.
- `src/shared/error-log/utils/deviceContext.ts` : version et build (`expo-application`), variante (`IS_DEV_VARIANT`), système et version, modèle (`expo-device`).
- [x] Tests Jest : limite de 20 et de 30 (FIFO), ordre, JSON invalide, effacement.

## Étape 2 — Nettoyage des données de santé

- Fonction pure `src/shared/error-log/utils/sanitizeErrorText.ts` (+ spec) :
  - [x] Retire tout ce qui suit `params:`, les chaînes entre guillemets (simples et doubles), les valeurs après `VALUES` / `SET`. Garde la requête SQL.
  - [x] Tronque le message (~300 caractères, constante).
  - [x] Appliquée au message et à la pile de chaque entrée, dans `addErrorLogEntry`.
- [x] Tests avec de vraies erreurs Drizzle (`Failed query: insert into "meds" … params: Doliprane,500 mg`, `update … set`), une erreur JS banale (inchangée), un message trop long.

## Étape 3 — Session et fermetures inattendues

- `src/shared/error-log/utils/session.ts` :
  - [x] État de session dans le kv-store : `running` (avec le début de session) ou `closed`.
  - [x] Premier plan → `running` + événement `foreground`. Arrière-plan → `closed` + événement `background`.
  - [x] Erreur fatale enregistrée → `closed` (pas d'`unexpected-exit` au lancement suivant).
  - [x] Au lancement : session restée `running` → entrée `unexpected-exit` avec le fil d'actions de cette session, enrichie par les infos natives (étape 5) si présentes. Marque l'entrée « dialogue à proposer ».
  - [x] Pas de traitement particulier en `__DEV__`.
- `src/shared/error-log/hooks/useSessionTracking.ts` : abonnement à `AppState`, appelé depuis `app/_layout.tsx`.
- [x] Tests Jest : session `running` → `unexpected-exit` ; session `closed` → rien ; fusion avec des infos natives (type `native-crash`, `anr`, `low-memory`) ; pas d'`unexpected-exit` après une fatale.

## Étape 4 — Capture des erreurs JS

- `src/shared/error-log/installErrorHandlers.ts`, appelé en premier dans `index.ts` (avant `expo-router/entry`) :
  - [x] `ErrorUtils.setGlobalHandler` : non fatale → entrée `non-fatal` puis gestionnaire précédent ; fatale → entrée `fatal`, session `closed`, signal « erreur fatale » (voir ci-dessous), gestionnaire précédent **non** appelé.
  - [x] Rejets de promesses non attrapés : suivi des rejets de Hermes (`HermesInternal.enablePromiseRejectionTracker`, en gardant le comportement LogBox en dev) → entrée `promise`.
  - [x] Route courante gardée en mémoire (mise à jour par l'étape 6) et ajoutée à chaque entrée.
- Affichage de l'erreur fatale :
  - [x] Petit émetteur dans `src/shared/error-log/utils/fatalErrorSignal.ts` (lu avec `useSyncExternalStore`, pas de Zustand).
  - [x] Dans `app/_layout.tsx`, si une fatale est signalée, `ErrorScreen` remplace tout le contenu.
- `ErrorBoundary.tsx` : [x] enregistre une entrée `render` (une seule fois par erreur).
- [x] Tests Jest : chaque type enregistré ; fatale → `ErrorScreen` affiché et gestionnaire précédent non appelé ; non fatale → gestionnaire précédent appelé ; `ErrorBoundary` enregistre.

## Étape 5 — Module natif `crash-capture`

Module Expo local `modules/crash-capture/` (autolinking par défaut de `modules/`, rien à modifier dans `android/` ni `ios/`) :

- [x] `expo-module.config.json` (plateformes `android` et `apple`).
- Android (Kotlin) :
  - [x] Écouteur du cycle de vie de l'application (`ApplicationLifecycleListener`, `onCreate`) : `Thread.setDefaultUncaughtExceptionHandler` qui écrit la trace dans un fichier du dossier privé, puis appelle le gestionnaire précédent.
  - [x] `getLastExitInfo()` : lit le fichier et `ActivityManager.getHistoricalProcessExitReasons` (dernière sortie), renvoie raison, date et trace (ANR / plantage natif : `traceInputStream`, tronquée).
  - [x] `clearLastExitInfo()` : efface le fichier.
  - [x] `simulateUnexpectedExit()` : tue le processus.
- iOS (Swift) : [x] seulement `simulateUnexpectedExit()` (fin immédiate du processus).
- Côté JS, dans `src/shared/error-log/utils/` : `nativeCrashCapture.android.ts`, `nativeCrashCapture.ios.ts` (lecture → `null`, effacement → rien, simulation → natif) et contrat `nativeCrashCapture.d.ts`.
- [x] Au lancement (étape 3), lecture puis effacement : type `native-crash` / `anr` / `low-memory` selon la raison, trace nettoyée (étape 2).
- [x] Mock Jest du module, tests de la conversion raison → type.
- [x] `make clean` puis build : le module est bien lié sur iOS et Android.

## Étape 6 — Fil d'actions dans l'app

- [x] Navigation : hook `src/shared/error-log/hooks/useNavigationBreadcrumbs.ts` (modèle de route via `useSegments`, ex. `/meds/[medId]`, jamais les paramètres), appelé dans `app/_layout.tsx`. Met aussi à jour la route courante (étape 4).
- [x] Appuis : appels `addBreadcrumb("…")` explicites, identifiants fixes en anglais :
  - `src/features/pillbox/MedScreen.tsx` : `med-form:submit` (Ajouter / Enregistrer / Ajouter à la prise), `med-form:back` (Retour / Annuler).
  - `src/features/pillbox/IntakeEditScreen.tsx` : `intake-form:save`, `intake-form:cancel`, `intake-form:delete`.
  - `src/features/pillbox/AppearanceScreen.tsx` : `appearance:validate`, `appearance:cancel`.
  - `src/features/pillbox/MedPickerScreen.tsx` : `med-picker:add`, `med-picker:cancel`.
  - `src/features/stocks/StockEditScreen.tsx` : `stock-form:save`, `stock-form:cancel`.
  - `src/features/today/MedLogEditScreen.tsx` : `med-log:delete` ; l'écran de log de prise (`intake-log`) : enregistrer / annuler.
  - `src/features/meds/MedSheetScreen.tsx` : `med:archive`.
  - Validation d'une prise depuis l'onglet Aujourd'hui (bouton de prise) : `today:take-intake`.
  - `src/features/notifications/SoundPickerScreen.tsx` : `sound-picker:validate`.
- [x] Test Jest d'un écran (ex. `MedScreen`) : l'appui écrit le bon identifiant, sans texte saisi.

## Étape 7 — Rapport et envoi

- Fonction pure `src/shared/error-log/utils/formatErrorReport.ts` (+ spec), avec `t: TFunction<"common">` :
  - [x] Phrase d'introduction (zone pour décrire le problème), contexte, dernière entrée en détail (pile, fil d'actions), une ligne par entrée plus ancienne (date, type, message court). Sans entrée : contexte et fil d'actions courant.
  - [x] Plafond du corps dans une constante (`MAXIMUM_REPORT_LENGTH`), pile tronquée en premier, puis les lignes anciennes.
- `src/shared/error-log/utils/sendErrorReport.ts` :
  - [x] Objet « Rapport d'erreur Pilbo » + version et build ; ouvre `openMail` ; si l'ouverture échoue, repli sur `Share.share` avec le même texte. `openMail` renvoie la promesse pour permettre le repli (adapter `openMail.spec.ts`).
- [x] Tests Jest : contenu, absence de données de santé, longueur maximale respectée, repli sur `Share.share`.

## Étape 8 — Points d'envoi dans l'UI

- `ErrorScreen` : [x] « Envoyer un rapport » remplace « Contactez-nous » quand une entrée existe (sinon comportement actuel). Libellé, rôle et indice d'accessibilité. Mettre à jour `ErrorScreen.spec.tsx`.
- Dialogue au lancement : [x] composant `src/shared/error-log/components/UnexpectedExitDialog.tsx` (`Dialog` du design-system), monté dans `app/_layout.tsx` : « Pilbo s'est fermée de façon inattendue. Voulez-vous nous envoyer un rapport ? », « Envoyer un rapport » / « Plus tard ». Proposé une seule fois par fermeture (marque retirée dès l'affichage). Test Jest.
- Écran Réglages, section « Votre avis » : [x] « J'ai trouvé un bug » envoie le rapport complet (`sendErrorReport`). « J'ai une idée » ne change pas. Mettre à jour `FeedbackSection.spec.tsx`.
- Section debug :
  - [x] Nouvelle ligne « Effacer le rapport » (`ClearErrorLogRow.tsx`), avec confirmation (`Dialog`), test Jest.
  - [x] `SimulateErrorRow.tsx` ouvre une `ActionSheet` : Erreur d'affichage, Erreur dans un bouton (exception levée dans le `onPress`), Erreur non fatale (`ErrorUtils.reportError`, qui appelle le gestionnaire global avec `isFatal = false`), Promesse rejetée, Fermeture inattendue (`simulateUnexpectedExit`). Mettre à jour `SimulateErrorRow.spec.tsx`.
- [x] `make i18n-extract`, traductions EN dans `common.json` et `settings.json`, ton de l'app (vouvoiement, phrases courtes).

## Étape 9 — Source maps

- [x] `.gitignore` : `source-maps/`.
- [x] `fastlane/Fastfile` :
  - Lane `ios beta` : générer la source map Hermes (variable `SOURCEMAP_FILE` pour la phase de bundle Xcode, vérifier la map composée Hermes), copiée dans `source-maps/ios-<version>-<build>.map`.
  - Lane `android bundle` (appelée aussi par `android beta`) : copier `android/app/build/generated/sourcemaps/react/release/index.android.bundle.map` (chemin à vérifier) dans `source-maps/android-<version>-<build>.map`.
  - Échec explicite si la map est introuvable.
- [x] `make symbolicate FILE=… MAP=…` (ou map retrouvée depuis la version et le build du rapport) avec `metro-symbolicate` (ajouter en dépendance de dev si absent), entrée dans `make help`.
- [x] Tester la symbolication sur une pile réelle d'un build Release (iOS, sur l'iPhone ; Android pas encore testé).

## Étape 10 — Politique de confidentialité

- [x] `website/src/locales/fr.json` et `en.json` : section « Rapports d'erreur » (journal gardé sur le téléphone, sans donnée de santé, envoyé seulement si vous le partagez vous-même), `privacy.trackingText` ajusté, `privacy.updated` à la date du jour.
- [x] `website/src/pages/privacy.html` : nouvelle section.
- [ ] `make build-github-pages` passe, aperçu avec `make preview-github-pages`.

## Étape 11 — Documentation

- [x] `docs/error_log.md` : fonctionnement (types, session, module natif), lire un rapport reçu, symboliquer une pile avec `make symbolicate`.
- [x] `docs/architecture.md` : `shared/error-log/` et `modules/` dans l'arborescence.
- [x] `docs/make_a_beta.md` / `docs/make_a_release.md` : vérifier que la source map du build est archivée.

## Étape 12 — Vérifications manuelles

- [x] Simulateur iOS (« Pilbo Dev ») : chaque cas de « Simuler une erreur », puis « J'ai trouvé un bug » : rapport complet, sans donnée de santé.
- [x] « Erreur dans un bouton » : `ErrorScreen` s'affiche au lieu de la fermeture.
- [x] « Fermeture inattendue » : au relancement, dialogue proposé une seule fois.
- [ ] Release iOS et Android : les mêmes cas.
- [ ] Mail complet, sans coupure, dans Mail (iOS) et Gmail (Android) avec un rapport à la taille maximale ; ajuster `MAXIMUM_REPORT_LENGTH` sinon.
- [ ] Lecteur d'écran (VoiceOver, TalkBack) : dialogue, feuille d'actions, boutons.
- [ ] Tu vérifies sur l'iPhone et le Galaxy S9.

## Étape 13 — Fin

- [x] `make tests` passe.
- [ ] Proposer une mise à jour de `CLAUDE.md` / docs si besoin (après ta validation seulement).
