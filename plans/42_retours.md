# Spec 42 — Retours des testeurs

## Contexte

Corriger trois retours des testeurs : ouvrir directement la modale Nouveau médicament pour la première prise, afficher toujours 4 prochaines prises dans le sélecteur de récurrence, et rendre l'option « Supprimer » du statut d'une prise moins ambiguë. Les autres retours (onglets, vibrations, texte des notifications) ne demandent aucun code. Spec et décisions : `specs/42_retours.md`.

À lire avant de commencer : `CLAUDE.md`, `docs/architecture.md` (règles de dossiers, i18n, accessibilité).

Fichiers existants concernés :

- `src/features/pillbox/IntakeEditScreen.tsx` (`onAddMed` → `/intake/med-picker`), `src/features/pillbox/MedPickerScreen.tsx`, `src/features/pillbox/hooks/useAllMeds.ts`, `src/features/pillbox/MedScreen.tsx` (`IntakeMedScreen` : `router.dismissAll()` après l'ajout).
- `src/domain/recurrence.ts` (`nextDueDates`, `SEARCH_LIMIT_DAYS`), `src/domain/recurrence.spec.ts`, `src/domain/intake.ts` (`WEEKLY_INTERVALS`, `MONTHLY_INTERVALS`), `src/features/pillbox/components/MonthlyRecurrenceFields.tsx`.
- `src/features/today/components/IntakeLogStatusField.tsx`, `src/features/today/IntakeLogEditScreen.tsx`, `src/features/today/IntakeLogEditScreen.spec.tsx`, `src/shared/i18n/locales/en/today.json`.
- e2e : `e2e/intake-edit.yaml`, `e2e/intake-recurrence.yaml`, `e2e/intake-log-edit.yaml`.

## Étape 1 — Premier médicament d'une prise

- Modale Nouvelle prise, bouton « Ajouter un médicament » (`IntakeEditScreen.tsx`) : s'il n'y a aucun médicament (même source que la liste, `useAllMeds`), `router.push("/intake/med")`, sinon `/intake/med-picker` comme aujourd'hui.
  - [ ] Garder la logique hors du rendu (petite fonction ou hook, ex. `useAddMedHref`).
  - [ ] Vérifier que la modale Nouveau médicament ouverte directement revient bien à la modale Nouvelle prise : après « Ajouter à la prise » (`dismissAll`) et après « Retour ».
- [ ] Tests Jest (`IntakeEditScreen.spec.tsx`) : aucun médicament → `/intake/med` ; au moins un médicament → `/intake/med-picker`.
- [ ] Vérifier les flows e2e `intake-edit.yaml` et `intake-recurrence.yaml` (la variante dev a des médicaments, donc toujours la liste) ; les adapter si besoin.

## Étape 2 — Sélecteur de récurrence

- `nextDueDates` (`src/domain/recurrence.ts`) : remplacer la limite fixe de 400 jours par une limite qui dépend du nombre de dates demandées et de l'intervalle (rythme Semaine et Mois), pour toujours trouver `count` dates.
  - [ ] Garder une borne finie (pas de boucle infinie si la récurrence ne donne aucune date).
  - [ ] Ne pas changer le résultat de `nextDueDate` (utilisé par `IntakeEditScreen.tsx` et `features/pillbox/utils/nextIntakes.ts`).
- [ ] Tests Jest (`recurrence.spec.ts`) : « 1 mois sur 6 » → 4 dates, y compris avec un début dans le passé et un jour 31 ; « 1 semaine sur 4 » → 4 dates ; cas existants inchangés.

## Étape 3 — Option « Effacer » du statut d'une prise

- Modale « Prise de HH:MM » (ouverte depuis une prise validée de l'écran Aujourd'hui ou d'un jour passé), champ « Statut » (`IntakeLogStatusField.tsx`) :
  - [ ] L'option « Supprimer » (valeur `none`) devient « Effacer ».
  - [ ] Quand elle est choisie, phrase d'aide sous le champ : « Ce que vous aviez noté sera effacé. La prise reste dans votre pilulier. » (texte secondaire, tokens, Dynamic Type sans casse).
  - [ ] Accessibilité : la phrase est lue par le lecteur d'écran après le changement d'option (ex. `accessibilityLiveRegion="polite"` ou annonce).
  - [ ] Vérifier que les 4 options tiennent sur l'iPhone 12 mini, avec un grand Dynamic Type.
- [ ] `make i18n-extract`, traductions EN dans `today.json` (ex. « Clear », « What you logged will be cleared. The intake stays in your pillbox. »), retirer la clé « Supprimer » si elle n'est plus utilisée.
- [ ] Tests Jest (`IntakeLogEditScreen.spec.tsx`) : libellé « Effacer », phrase visible seulement quand l'option est choisie.
- [ ] e2e `intake-log-edit.yaml` : `tapOn: "Supprimer"` → `"Effacer"`.

## Étape 4 — Vérifications manuelles

- [ ] Simulateur iOS (« Pilbo Dev ») : supprimer les données (section debug), créer une prise → la modale Nouveau médicament s'ouvre directement ; ajouter un médicament → retour sur la modale Nouvelle prise.
- [ ] Rythme Mois, « 1 mois sur 6 » : 4 lignes dans « Prochaines prises ».
- [ ] Option « Effacer » et sa phrase d'aide, avec VoiceOver.
- [ ] `make test-e2e` passe.

## Étape 5 — Fin

- [ ] `make tests` passe.
- [ ] Proposer une mise à jour de `CLAUDE.md` / docs si besoin (après ta validation seulement).
