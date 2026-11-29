# Plan : assistant de création d'une prise

Spec : `specs/44_intake_wizard.md`.

## Principes

- `isIntakeDueOn` (`src/domain/recurrence.ts`) reste le point unique. On y ajoute le cycle et la date de fin, et Aujourd'hui, les rappels, le stock, le calendrier et la prochaine prise en profitent sans autre changement.
- Un seul brouillon (`useIntakeDraft`, déjà fourni par `src/app/intake/_layout.tsx`) pour l'assistant, la modale Prise et les écrans empilés.
- Les étapes de l'assistant sont des écrans empilés dans la modale `intake` : « Retour » natif, glissement de retour, et brouillon partagé.

## Étapes

### 1. Domaine et données

- [x] `src/domain/intake.ts` : `IntakeFrequency` gagne `cycle`. `Intake` / `IntakeRecurrence` gagnent `cycleOnDays`, `cycleOffDays` (`number | null`) et `endsOn` (`string | null`). Constantes `DEFAULT_CYCLE_ON_DAYS` = 21 et `DEFAULT_CYCLE_OFF_DAYS` = 7.
- [x] `src/domain/recurrence.ts` :
  - `isIntakeDueOn` : rien après `endsOn` (dernier jour inclus). En `cycle`, prévu si `(jours depuis startsOn) % (on + off) < on`.
  - `periodDaysOf` gère `cycle`. `nextDueDates` s'arrête à `endsOn`.
  - Nouvelle fonction `isIntakeEnded(recurrence, today)`.
- [x] `src/shared/database/schema.ts` : colonnes `cycle_on_days`, `cycle_off_days` (entiers nullables) et `ends_on` (texte nullable).
- [x] Nouvelle migration `0004` avec `make db-generate` (règle des migrations). Les prises existantes gardent `NULL`.
- [x] `intakeRecord.ts` (`toIntakeRecurrence`, `selectActiveIntakes`), `getIntakeById` et les autres lectures de `intake` : lire les nouvelles colonnes. Il faut aussi les ajouter aux versions du calendrier (`getMonthHistory`, `IntakeVersion`).
- [x] `saveIntake` : enregistrer les nouvelles colonnes, et les inclure dans `scheduleSignature`.
  - **Relance** : si la prise en base est terminée (`endsOn` < aujourd'hui) et que la nouvelle ne l'est plus, on crée toujours une nouvelle version avec `startsOn` = `createdOn` = aujourd'hui, même sans historique.
- [x] `seed.ts` / `fixtures.ts` : une prise en cycle et une prise terminée dans les données de test.
- [x] Tests Jest : `recurrence.spec` (cycle, date de fin, prochaine prise), `saveIntake.spec` (relance à partir d'aujourd'hui), repositories (nouvelles colonnes), migration.
- [x] `docs/database.md` (section Schéma) et `docs/notifications.md` si besoin.

### 2. Effets du domaine (sans nouvelle interface)

- [x] Vérifier par des tests, et corriger si besoin :
  - Aujourd'hui (`getIntakesOfDay`).
  - Rappels (`planIntakeDays`) : aucun rappel après `endsOn`.
  - Prévisions de stock (`stockForecast`) : la consommation s'arrête à `endsOn`.
  - Calendrier (`monthGrid`) : pas d'oubli après `endsOn`, ni entre la fin et la relance.
- [x] Formatteurs (`recurrenceFormatters.ts`) :
  - Résumé du cycle : « 21 jours de prise, puis 7 jours de pause ».
  - « Jusqu'au 12 décembre ».
  - Les résumés de la modale Stock (`stocks/utils/formatters.ts`), de l'écran détail Médicament et des notifications suivent.

### 3. Brouillon

- [x] `utils/intakeDraft.ts` :
  - `dayMode` est remplacé par un rythme dérivé du brouillon : `everyDay` | `someDays` | `weekly` | `monthly` | `cycle`.
  - `withRhythm` remplace `withDayMode` / `withFrequency`.
  - `endsOn` et les champs du cycle entrent dans `draftSignature` et `toIntakeToSave`.
- [x] `useIntakeDraft` : `setRhythm`, `setCycleOnDays`, `setCycleOffDays`, `setEndsOn`.
- [x] Validation (`validators.ts`) : `endsOn` ≥ `startsOn`.
- [x] Tests Jest associés.

### 4. Drawer « Rythme » et réglages

- [x] Design-system : composant `OptionSheet` (drawer de choix radio, avec titre, options, exemple sous chaque option et chevron facultatif). Il est construit sur la base d'`ActionSheet` (`Modal` + `useSlideUp`, « Réduire les animations », focus accessibilité). Rôles `radiogroup` / `radio`.
- [x] `RhythmSheet` (feature pillbox) : les 5 options. « Tous les jours » s'applique et ferme le drawer. Les autres options ferment le drawer, puis poussent `/intake/recurrence`.
- [x] `IntakeRhythmRow` : ligne avec chevron (résumé + « Prochaine : … »), qui remplace `IntakeDaysField`.
- [x] `IntakeRecurrenceScreen` : on retire le segmenté Jour / Semaine / Mois. Les champs affichés suivent le rythme du brouillon (`WeekdayRecurrenceFields`, `MonthlyRecurrenceFields` ou `CycleRecurrenceFields`).
- [x] `CycleRecurrenceFields` :
  - Deux `Stepper` (« Jours de prise », « Jours de pause », minimum 1).
  - Date de début (`StartDatePicker`).
  - Aperçu des prochains jours de prise et de pause (masqué aux lecteurs d'écran, avec un libellé de groupe). Il s'inspire de `WeeklyPreview`.
- [x] `IntakeEndsOnField` : ligne « Jusqu'à quand ? » qui déplie `StartDatePicker` (jours avant `startsOn` grisés). Bouton « Pas de date de fin », et texte d'aide.
- [x] Tests RNTL (drawer, rythme, cycle, date de fin).

### 5. Assistant

- [x] Routes : `src/app/intake/new-meds.tsx`, `new-schedule.tsx` et `new-review.tsx`. Le bouton « + » et l'état vide de l'écran Pilulier poussent `/intake/new-meds`.
- [x] `WizardProgress` : barre en 3 segments (masquée aux lecteurs d'écran) et « Étape X sur 3 ». L'étape est annoncée dans le titre accessible.
- [x] Étape 1 · `NewIntakeMedsScreen` :
  - Liste à cocher (`CheckableMedRow`, sur la base de `PickerMedRow`). Une fois le médicament coché, son compteur « Combien ? » apparaît (logique de quantité et unité selon la forme, reprises d'`IntakeMedEditRow`).
  - « Nouveau médicament » mène à `/intake/med`. Au retour, le médicament est coché.
  - Footer « Continuer avec N médicament(s) », visible si au moins un médicament est coché.
  - État vide : illustration, texte et bouton central.
- [x] Étape 2 · `NewIntakeScheduleScreen` :
  - Badges des médicaments, en texte seul.
  - `IntakeTimeRow`, `IntakeRhythmRow` et `IntakeEndsOnField`.
  - Footer « Continuer ».
- [x] Étape 3 · `NewIntakeReviewScreen` :
  - Aperçu avec la carte de prise existante (`IntakeCard`, ou sa partie visuelle sans `onPress`), date de fin comprise.
  - « Options facultatif » : `ReminderIntervalField` et `IntakeSoundField`.
  - Footer « Créer la prise » : il enregistre, puis ferme l'assistant.
- [x] Abandon : `useModalClosing` sur chaque étape (« Annuler » et glissement vers le bas).
- [x] Textes i18n FR/EN (namespace `pillbox`), puis `make i18n-extract`.
- [x] Tests RNTL des trois étapes et de l'état vide.

### 6. Modale Prise (modification) et écran Pilulier

- [x] `IntakeEditScreen` :
  - Nouvel ordre : Médicaments, Heure, Rythme (`IntakeRhythmRow`), Jusqu'à quand ? (`IntakeEndsOnField`), Répéter le rappel, Son, puis Supprimer.
  - Elle sert maintenant seulement à la modification.
- [x] `IntakeCard` : « Jusqu'au … » quand une date de fin est définie.
- [x] `PillboxScreen` / `usePillboxData` : on sépare les prises en cours et les prises terminées (`isIntakeEnded`). La section « Terminées » s'affiche en bas. Un appui sur une carte ouvre la modale Prise, pour relancer la prise ou la supprimer.
- [x] Écran détail Médicament : une prise terminée reste dans la liste des prises, avec la mention « Prise terminée ». Elle ne compte pas comme prise en cours : l'archivage du médicament reste possible (`getActiveIntakesOfMed`, `ArchiveRefusedDialog`, `useMedArchiving`).
- [x] Tests RNTL (ordre de la modale, section « Terminées », écran détail Médicament et archivage).

### 7. Vérification

- [x] `make tests` passe.
- [ ] Simulateur iOS (iPhone 12 mini, grand texte, VoiceOver) : assistant complet, état vide, cycle, date de fin, relance d'une prise terminée.
- [ ] Émulateur Android : même parcours, taille de police 2,0×.
- [x] Flows Maestro iOS (simulateur iPhone 17e, en français) :
  - Créer une prise via l'assistant (cas simple, cycle, avec date de fin), état vide : `e2e/intake-wizard.yaml`.
  - Mettre à jour les flows existants qui passaient par la modale Prise pour créer une prise (`intake-edit`, `intake-recurrence`, `settings`, `pillbox`).
  - 14 flows sur 16 passent. `low-stock-notice` échoue (dialogue « Pilbo s'est fermée de façon inattendue » après `stopApp`, probablement déjà le cas avant cette spec), `settings` a échoué une fois dans la suite et passe seul.
- [ ] Flows Maestro Android (`make android-test-e2e`).

### 8. Retours sur l'assistant

- [x] L'assistant passe dans un écran plein (route `new-intake/`, poussée depuis le Pilulier) : retour « Pilulier » à l'étape 1, « Retour » ensuite, glissement de retour entre les étapes, dialogue d'abandon en quittant avec des choix. « Nouveau médicament », « Quand prendre mes médicaments » et « Son du rappel » restent en drawer (modale) par-dessus.
- [x] Drawer « Rythme » : le choix coché suit la vraie récurrence (7 jours = « Tous les jours »).
- [x] « À partir du » devient le titre de la section, avec la ligne de date pleine largeur en dessous (« Quel jour du mois ? » en mensuel).
- [x] À l'ouverture du calendrier (« Jusqu'à quand ? », « À partir du »), l'écran défile pour le montrer en entier.
- [x] Étape 3 : « Options » en titre, avec une pastille « Facultatif ».
- [x] Étape 3 : suppression de « Déjà réglées pour vous. Modifiables à tout moment. ».
- [x] « Pas de date de fin » referme le calendrier de « Jusqu'à quand ? ».
- [x] « Certains jours de la semaine » : liste des 7 jours avec une coche en début de ligne (`WeekdayChecklist`). « Toutes les X semaines » garde les ronds Lu…Di.
