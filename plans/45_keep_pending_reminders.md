# Bug : « Je l'ai pris » sur un rappel efface aussi le rappel d'une autre prise

## Contexte

Une bêta-testeuse Android a deux prises à des heures proches. Les deux rappels sont affichés en même temps dans le volet de notifications. Quand elle touche « Je l'ai pris » sur l'un, l'autre disparaît aussi.

Le bug n'a pas été corrigé lors du travail sur les notifications : le comportement existe depuis le premier commit (`2407997`).

**Cause** : `handleReminderAction` appelle `rescheduleReminders`, qui appelle `resetReminders` (`src/features/notifications/notifications.ts:40`). Celui-ci fait un nettoyage complet :

- `cancelAllScheduledNotificationsAsync()` : normal, tout est replanifié ;
- `dismissAllNotificationsAsync()` : **efface toutes les notifications affichées**, y compris celle de l'autre prise, toujours en attente ;
- `setBadgeCountAsync(0)`.

Le même effet se produit sur iOS, et aussi à chaque ouverture de l'app, à chaque validation dans l'écran Aujourd'hui, etc. (tous les déclencheurs de `rescheduleReminders`).

## Correction proposée

N'effacer que les notifications affichées devenues inutiles. Garder les rappels affichés des prises **du jour encore en attente** (prise prévue aujourd'hui, sans log).

Effacées (comme aujourd'hui) :

- rappels d'une prise déjà loguée (prise / sautée), supprimée, ou d'un autre jour ;
- alertes de stock bas et avertissement « ouvrez l'app ».

Choix validé : un rappel reste affiché tant que sa prise n'est pas validée. Ouvrir l'app ne vide plus les rappels des prises en attente du volet Android / centre de notifications iOS. Ils partent quand la prise est validée (écran Aujourd'hui ou bouton de la notification) ou balayés par l'utilisateur.

## Étapes

- [x] Fonction pure `triagePresentedNotifications(presented, pendingReminderIntakes)` dans `src/features/notifications/utils/presentedNotifications.ts` : renvoie les identifiants à effacer et le nombre de prises encore affichées. Lit l'intake via `reminderIntakeOf` (`utils/reminderActions.ts`).
- [x] `rescheduleReminders.ts` : calculer les prises du jour en attente (`planIntakeDays(...)` premier jour s'il est aujourd'hui, moins `todayLogs`, comme `planTodayReminders` dans `utils/planReminders.ts`) et les passer à `resetReminders`.
- [x] `notifications.ts` / `resetReminders` : remplacer `dismissAllNotificationsAsync()` par `getPresentedNotificationsAsync()` + `dismissNotificationAsync(id)` pour chaque identifiant obsolète. Le patch Android retrouve déjà le tag (`presentationGroup`) à partir de l'identifiant lors d'un dismiss.
- [x] Badge iOS : au lieu de `0`, nombre de prises distinctes dont un rappel reste affiché (via `reminderBadge`, `undefined` sur Android → 0).
- [x] Tests Jest : la fonction pure (prise en attente gardée, prise loguée / autre jour / non-rappel effacés) et `resetReminders` (mock expo-notifications : seuls les obsolètes sont effacés).
- [x] `docs/notifications.md` : mettre à jour l'étape 5 (« nettoyage complet ») et la section Actions sur les rappels.
- [ ] `make tests`.

## Vérification

- Simulateur iOS : deux prises à 1 min d'écart, laisser les deux rappels s'afficher, app en arrière-plan, « Je l'ai pris » sur l'un → l'autre reste dans le centre de notifications, badge = 1.
- Émulateur Android : même scénario (bouton d'action en arrière-plan / app tuée).
- Valider une prise dans l'écran Aujourd'hui → son rappel affiché disparaît, l'autre reste.
