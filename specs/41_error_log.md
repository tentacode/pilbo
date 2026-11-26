# Journal d'erreurs local

## Contexte

Une testeuse de la bêta Android a vu l'app se fermer deux fois en appuyant sur « Ajouter » (modale Nouveau médicament), après avoir rempli le nom et le dosage. L'app s'est fermée sans message et le médicament n'était pas enregistré : c'est probablement un plantage natif (champ texte ou clavier), avant même l'exécution du JS. Rien n'apparaît dans la Play Console, et le plantage ne se reproduit pas sur l'émulateur. Il nous faut de quoi diagnostiquer ce genre de problème sans service tiers.

## Objectif

Enregistrer les erreurs sur le téléphone, puis permettre au testeur d'envoyer lui-même un rapport.

Principes :

- 100 % local : pas de Sentry, la permission `INTERNET` reste retirée de « Pilbo ».
- Rien ne quitte le téléphone sans une action du testeur (partage manuel).
- Aucune donnée de santé dans le rapport : pas de nom de médicament, de dosage, de note ni d'horaire de prise.

## Périmètre

### 1. Capture des erreurs JS

- Erreurs pendant l'affichage d'un écran : l'`ErrorBoundary` existant (`shared/error-handling/ErrorBoundary.tsx`) les enregistre.
- Erreurs non attrapées (`onPress`, timers, etc.) : `ErrorUtils.setGlobalHandler`, installé le plus tôt possible. C'est le cas de la testeuse (`JavascriptException` dans la Play Console, sans message).
  - Erreur non fatale : enregistrée, puis transmise au gestionnaire précédent (comportement inchangé).
  - Erreur fatale : enregistrée, puis l'app affiche `ErrorScreen` à la place de tout le contenu, **au lieu de se fermer**. Le gestionnaire précédent n'est pas appelé. Les données ne risquent rien (écritures SQLite synchrones et atomiques) : il suffit de relancer l'app.
- Promesses rejetées sans `catch` : suivi des rejets de Hermes, enregistrées comme erreurs non fatales.
- Écriture **synchrone** (SQLite synchrone), pour qu'elle aboutisse avant que l'app ne se ferme.

### 2. Contenu d'une entrée

- Date, type (`render` / `fatal` / `non-fatal` / `promise` / `unexpected-exit` / `native-crash` / `anr` / `low-memory`), message, pile d'appels.
- Message et pile nettoyés de toute donnée de santé (voir Décisions).
- Version, numéro de build, variante (dev ou prod).
- Système et version, modèle du téléphone.
- Écran affiché (route Expo Router, sans paramètres sensibles).
- Fil d'actions : les 30 derniers événements (navigations, appuis sur les boutons clés comme « Ajouter », « Enregistrer » ou « Retour », passage en arrière-plan et retour au premier plan), sans aucune donnée saisie.

### 3. Fil d'actions et fermetures inattendues

Le fil d'actions est la source de base : il permet d'envoyer un rapport même quand aucune erreur n'a pu être attrapée.

- Chaque événement est écrit **au fil de l'eau** (synchrone), pas seulement à la fermeture : il survit à un plantage natif.
- Au passage au premier plan, la session est marquée « en cours ». Au passage en arrière-plan, elle est marquée « terminée proprement ». Android peut tuer une app en arrière-plan : ce n'est pas un plantage.
- Au lancement suivant, une session restée « en cours » produit une entrée `unexpected-exit` (fermeture inattendue au premier plan), avec le fil d'actions de cette session. Elle est enrichie par la capture native Android (section 4) quand elle est disponible.
- Ça couvre aussi une sortie sans erreur (ex. un `router.back()` de trop sur le premier écran Android).

### 4. Capture native Android

Module Expo local (Kotlin) dans `modules/`, lié automatiquement :

- **Exceptions Java/Kotlin non attrapées** : `Thread.setDefaultUncaughtExceptionHandler`, installé au démarrage de l'app. Il écrit la trace dans un fichier du dossier privé de l'app, puis appelle le gestionnaire précédent : le plantage se produit comme avant.
- **Raison de la dernière fermeture** : `ActivityManager.getHistoricalProcessExitReasons` (Android 11+, `minSdk` est déjà 30), lue au lancement suivant. On obtient la raison (plantage, plantage natif, ANR, manque de mémoire, fermeture par l'utilisateur) et, pour les ANR et les plantages natifs, la trace fournie par le système.
- Au lancement, le JS lit ces informations, les ajoute au journal (type `native-crash` / `anr` / `low-memory`, rattachées à l'entrée `unexpected-exit`), puis efface le fichier.
- iOS : implémentation vide (fichiers `.ios.ts` / `.android.ts` et contrat `.d.ts`, comme le reste du code propre à une plateforme), sauf la fonction de simulation d'une fermeture inattendue (voir Décisions). MetricKit reste hors périmètre.

Impacts :

- Nouveau code natif : la fonctionnalité nécessite un nouveau build (pas seulement Metro).
- Pas de nouvelle permission ni de dépendance externe.
- `prebuild --clean` ne doit pas perdre le module (module local dans `modules/`, pas de modification à la main de `android/`).

### 5. Stockage

- Les 20 dernières entrées au maximum, les plus anciennes supprimées.
- Stockage dans `expo-sqlite/kv-store` (voir Décisions).

### 6. Envoi du rapport

**Bouton « Envoyer un rapport »** : ouvre un e-mail prérempli avec `openMail` (`shared/mail/openMail.ts`, `mailto:` déjà utilisé par « Contactez-nous » et « Envoyer un retour »).

- Objet : « Rapport d'erreur Pilbo » + version et numéro de build.
- Corps : une phrase d'introduction pour la personne, puis le rapport compact (contexte, dernière erreur, pile minifiée, fil d'actions de la session). Quelques Ko au maximum : certaines apps de messagerie coupent les `mailto:` trop longs.
- La personne voit tout le contenu avant d'envoyer : rien ne part sans elle.
- Si aucune app de messagerie ne s'ouvre : repli sur le menu « Partager » du système (`Share.share` de React Native), avec le même texte, pour l'envoyer par une autre app (messagerie, notes…).

Ce bouton apparaît à trois endroits :

1. **`ErrorScreen`** (erreur d'affichage ou erreur JS fatale) : « Envoyer un rapport » remplace « Contactez-nous » quand une entrée existe.
2. **Au lancement suivant une fermeture inattendue** (`unexpected-exit`, plantage natif, ANR, manque de mémoire) : dialogue « Pilbo s'est fermée de façon inattendue. Voulez-vous nous envoyer un rapport ? », avec « Envoyer un rapport » et « Plus tard ». Proposé une seule fois par fermeture.
3. **Écran Réglages** : la ligne existante « J'ai trouvé un bug » (section « Votre avis ») joint le rapport (voir Décisions).

Autres points :

- Ligne « Effacer le rapport » dans la section debug des réglages.
- Textes dans le ton de l'app (vouvoiement, phrases courtes, pas de jargon), via l'i18n.
- Accessibilité : libellés, rôles, zones tactiles de 44 pt, dialogue lisible au lecteur d'écran.

### 7. Source maps

- `make android-beta`, `make android-bundle` et `make testflight` archivent la source map Hermes de chaque build, nommée avec la version et le numéro de build, non versionnée (voir Décisions).
- Une commande `make symbolicate FILE=…` retrouve les vrais fichiers et lignes avec `metro-symbolicate`.
- Doc dans `docs/` : comment lire un rapport reçu.

### 8. Politique de confidentialité

- Page Confidentialité du site vitrine (`website/src/pages/privacy.html`, textes dans `website/src/locales/fr.json` et `en.json`) : nouvelle section « Rapports d'erreur » (voir Décisions).

## Hors périmètre (phase 2 éventuelle)

- Plantages natifs iOS (MetricKit).
- Symbolication des traces natives C++ (bibliothèques natives sans symboles).
- Envoi automatique, service tiers, opt-in réseau.

## Tests

- Jest : enregistrement (chaque type), limite de 20 entrées, fil d'actions, formatage du rapport, absence de données de santé.
- Jest : nettoyage des messages et des piles, avec de vraies erreurs Drizzle (`Failed query: … params: …`).
- Jest : détection d'une session restée « en cours » (`unexpected-exit`), fusion avec les infos natives ; pas d'`unexpected-exit` après une erreur fatale enregistrée.
- Jest : erreur fatale du gestionnaire global → `ErrorScreen` affiché, gestionnaire précédent non appelé ; contenu et longueur du mail ; repli sur `Share.share`.
- Manuel : chaque cas de « Simuler une erreur » (section debug, feuille d'actions), puis vérifier le rapport envoyé, en Release sur iOS et Android.
- Manuel : « Erreur dans un bouton » : l'app affiche `ErrorScreen` au lieu de se fermer.
- Manuel : dialogue au lancement après « Fermeture inattendue », proposé une seule fois.
- Manuel : le mail s'ouvre complet, sans coupure, dans Mail (iOS) et Gmail (Android) avec un rapport à la taille maximale ; ajuster le plafond sinon.
- Symbolication d'une pile réelle issue d'un build Release.

## Décisions

- **Stockage** : `expo-sqlite/kv-store`, en écriture synchrone (comme `shared/storage/synchronousStorage.ts`). Pas de table SQLite ni de migration : le journal fonctionne avant les migrations Drizzle et même si elles échouent (`DatabaseErrorScreen`).
- **Conservation** : files « premier entré, premier sorti » : 20 entrées et 30 événements de fil d'actions au maximum, les plus anciens supprimés. Pas d'expiration. Effacement uniquement par « Effacer le rapport » (section debug).
- **Fil d'actions** :
  - Changements d'écran enregistrés automatiquement depuis `app/_layout.tsx`, sous forme de modèle de route (ex. `/meds/[medId]`, sans l'identifiant). Ça couvre l'ouverture et la fermeture des modales.
  - Appuis sur les boutons clés : appels explicites (ex. `addBreadcrumb("med-form:add")`) dans les `onPress` choisis, avec des identifiants fixes en anglais, jamais de texte d'UI. La liste exacte est fixée dans le plan. Les `testID` ne sont pas utilisés (presque aucun dans l'app).
- **Données de santé** : une fonction pure nettoie le message et la pile de chaque entrée : retire ce qui suit `params:`, les chaînes entre guillemets et les valeurs après `VALUES` / `SET`, puis tronque le message (~300 caractères). La requête SQL est gardée, utile au diagnostic.
- **Erreur fatale et fermeture inattendue** : une erreur fatale enregistrée marque la session comme terminée. Au lancement suivant, pas d'entrée `unexpected-exit` ni de dialogue (le rapport a déjà été proposé dans `ErrorScreen`).
- **Mode développement** : pas de traitement particulier. En Debug (Metro), un rechargement du JS peut produire une fausse fermeture inattendue et le dialogue, comme en Release.
- **Dialogue au lancement** : proposé à tous les utilisateurs (rien ne distingue un build bêta d'un build public).
- **Écran Réglages** : pas de nouvelle ligne. « J'ai trouvé un bug » (section « Votre avis ») joint toujours le rapport au mail : une zone pour décrire le problème en haut, puis le contexte, le fil d'actions et les entrées s'il y en a. Ça couvre aussi un bug sans plantage.
- **Contenu du mail** : dernière entrée en détail (pile, fil d'actions), puis une ligne par entrée plus ancienne (date, type, message court).
- **Taille du mail** : aucune limite fiable n'est documentée pour les `mailto:` (elle dépend de l'app de messagerie). Plafond dans une constante, la pile est tronquée en premier, ajusté après le test manuel sur Mail (iOS) et Gmail (Android).
- **Source maps** : archivées dans `./source-maps/` à la racine du dépôt, ajouté au `.gitignore`. Un fichier par build : `<plateforme>-<version>-<build>.map`.
- **Simulations (section debug)** : la ligne « Simuler une erreur » ouvre une feuille d'actions (`ActionSheet` du design-system), identique sur iOS et Android :
  - Erreur d'affichage (`render`) ;
  - Erreur dans un bouton (`fatal`, affiche `ErrorScreen`) ;
  - Erreur non fatale ;
  - Promesse rejetée ;
  - Fermeture inattendue (le module natif tue le processus, implémenté sur iOS et Android).

  Pas de simulation propre à une plateforme (plantage natif, ANR) ni peu fiable (manque de mémoire) : la capture native Android est couverte par les tests Jest côté JS (lecture et fusion des infos natives).

- **Politique de confidentialité** : nouvelle section « Rapports d'erreur » (FR/EN) : journal gardé sur le téléphone, sans donnée de santé, envoyé seulement si vous le partagez vous-même. La date de mise à jour change, et la phrase « ne mesure pas votre utilisation de l'app » (`privacy.trackingText`) est ajustée pour rester exacte.
