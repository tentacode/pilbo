# Base de données

SQLite local via `expo-sqlite`, manipulé avec Drizzle ORM. Aucune donnée ne quitte le téléphone.

## Fonctionnement global

### Fichiers (`src/shared/database/`)

```
database.ts             // ouvre pilbo.db (expo-sqlite) + drizzle, active les clés étrangères
schema.ts               // tables Drizzle : source de vérité des types
types.ts                // type Database (base Drizzle synchrone, app et tests)
migrations/             // généré par drizzle-kit, ne pas modifier à la main
fixtures.ts             // données de debug insérées au premier lancement (debug), avec ~45 jours d'historique
seed.ts                 // seedDatabase(database)
clearDatabase.ts        // clearDatabase(database) : vide intake_log, med_log, stock, med, intake, intake_med
resetDatabase.ts        // resetDatabase(database) : clearDatabase puis seedDatabase
hooks/useDatabaseReady.ts // migration au démarrage, puis callback onMigrated
DatabaseErrorScreen.tsx // écran affiché si la migration ou le seed échoue
testDatabase.ts         // base better-sqlite3 en mémoire pour Jest
testHelpers.ts          // utilitaires de test (countRows)
sql.d.ts                // import des fichiers .sql (migrations)
```

### Au démarrage

1. `src/app/_layout.tsx` appelle `useDatabaseReady()`.
2. `migrate()` applique les migrations pas encore jouées (table `__drizzle_migrations`).
3. Callback `onMigrated` : `setupFirstLaunch()` (`features/onboarding/utils/`).
   - Variante dev (`APP_VARIANT=dev`, « Pilbo Dev ») et premier lancement après installation : `seedDatabase()` insère les fixtures (si la table `med` est vide, dans une transaction), et l'onboarding est marqué comme fait.
   - Sinon : rien. Plus de re-seed quand la base est vide.
   - Premier lancement = clé `onboarding` absente du kv-store (`expo-sqlite/kv-store`, voir le store `features/onboarding/store/onboardingStore.ts`).
4. Le splash est masqué quand polices et base sont prêtes. En cas d'erreur : `DatabaseErrorScreen`.

- La base vit dans le dossier par défaut d'`expo-sqlite`.
- Une réinstallation depuis Xcode conserve les données. Pour repartir de zéro : supprimer l'app.
- Réglages, section « Debug » (10 appuis sur « Version », state local non persisté, disponible dans les deux variantes) :
  - « Supprimer les données » : après confirmation, supprime toutes les données et réaffiche l'onboarding. Pas de seed au lancement suivant.
  - « Réinitialiser avec des données de test » : après confirmation, vide puis réinsère les fixtures, onboarding marqué comme fait.
  - Les écrans relisent la base au focus de l'onglet.
- Le seed est temporaire (debug), il disparaîtra quand on pourra créer des prises dans l'app.

## Écrire une migration

1. Modifier `src/shared/database/schema.ts` (ex. ajouter `note: text("note")` à `medTable`).
2. `make db-generate` : crée `migrations/000X_<nom>.sql` et met à jour `migrations/migrations.js`.
3. Relire le SQL généré (SQLite ne sait pas tout faire avec `ALTER TABLE` : drizzle-kit peut recréer la table).
4. Rebuild l'app (`make build-simulator`) : la migration est jouée au lancement suivant.
5. Mettre à jour la section [Schéma](#schéma) ci-dessous.

### Règle des migrations

Les testeurs TestFlight et Play Store ont de vraies données : aucune perte n'est acceptable.

- Chaque changement de schéma crée une **nouvelle migration** (`make db-generate`).
- On ne modifie ni ne supprime **jamais** une migration existante.
- Chaque migration conserve les données existantes (conversion des données si besoin).
- Même logique pour les réglages persistés (kv-store) : un changement de format envoyé doit relire l'ancien.

## Écrire une requête

- Une requête appartient à une feature : `src/features/<feature>/queries/<nomDeLaRequete>.ts`.
- Elle reçoit la base en paramètre (`database: Database`) : l'app passe la vraie base, les tests une base en mémoire.

### Lecture : SQL brut

```ts
export function selectMeds(database: Database, condition: SQL): Med[] {
  const records = database.all<MedRecord>(sql`
    SELECT
      ${medTable.id} AS id,
      ${medTable.name} AS name
      ...
    FROM ${medTable}
    WHERE ${medTable.archivedOn} IS NULL AND ${condition}
  `);
  return records.map(toMed);
}
```

- Colonnes via `${table.colonne}`, jamais de nom en dur.
- Alias en camelCase (`AS archivedOn`).
- Le résultat brut n'est pas converti : JSON en texte, booléens en `0`/`1`. Convertir vers le type du domaine (ex. `toMed` dans `queries/medRecord.ts`).
- Jointures : assembler les lignes en agrégats (voir `getAllIntakes.ts`).

### Écriture : Drizzle ORM

```ts
database
  .insert(intakeTable)
  .values({ hour: 8, minute: 20, days: ["monday"], reminderIntervalMinutes: 10 })
  .run();

database
  .update(medTable)
  .set({ archivedOn: "2026-11-04" })
  .where(sql`${medTable.id} = ${medId}`)
  .run();

database
  .delete(intakeTable)
  .where(sql`${intakeTable.id} = ${intakeId}`)
  .run();
```

- Toujours terminer par `.run()`, `.get()` ou `.all()` : la base est synchrone.
- Ici Drizzle convertit JSON, booléens et génère l'UUID.

### Tester

```ts
const database = createTestDatabase(); // migrations + seed
const empty = createTestDatabase({ seed: false });
```

Test à côté de la requête : `queries/getAllIntakes.spec.ts`.

## Subtilités

- **Types du schéma** : `MedRow`, `NewMedRow`… (`$inferSelect` / `$inferInsert`) dans `schema.ts`.
- **Colonnes JSON** : `text("design", { mode: "json" }).$type<PillDesign>()`. Drizzle sérialise à l'écriture et parse à la lecture ORM, **pas** en SQL brut (`JSON.parse` nécessaire).
- **Booléens** : SQLite stocke `0`/`1`. `integer({ mode: "boolean" })` convertit côté ORM, pas en SQL brut (`=== 1`).
- **UUID** : `$defaultFn(generateId)` (`randomUUID` d'`expo-crypto`), uniquement pour les écritures Drizzle. `expo-crypto` est chargé à la demande car `drizzle-kit` lit le schéma dans Node. En test, il est remplacé par `crypto.randomUUID` (`jest.setup.ts`).
- **Transactions** : `database.transaction((transaction) => { ... })`, callback **synchrone**, utiliser `transaction` et pas `database` à l'intérieur.
- **Clés étrangères** : désactivées par défaut dans SQLite, activées à l'ouverture (`PRAGMA foreign_keys = ON`), y compris dans la base de test.
- **Dates en texte local** : `intake_log` et `med_log` stockent ses dates en heure locale, sans fuseau (`"2026-10-14T08:20"`). Filtre du jour simple (`LIKE '2026-10-14%'`), lisible depuis Swift. Conversion avec `toLocalDate`, `toLocalDateTime`, `fromLocalDateTime` (`src/domain/intakeLog.ts`).
- **Résultats bruts = casts** : `database.all<Type>(...)` ne vérifie rien. Toute requête doit avoir son test.

## Schéma

### `med`

Un médicament existe indépendamment des prises : il peut être dans une ou plusieurs prises, ou dans aucune (pris librement depuis l'onglet Médicaments).

| Colonne       | Type                     | Contraintes                                           |
| ------------- | ------------------------ | ----------------------------------------------------- |
| `id`          | text (UUID)              | clé primaire                                          |
| `name`        | text                     | obligatoire                                           |
| `strength`    | text                     | obligatoire, texte libre, `""` si absent (« 250 mg ») |
| `detail`      | text                     | obligatoire, `""` par défaut (« Avec le repas »)      |
| `design`      | text (JSON `PillDesign`) | obligatoire                                           |
| `archived_on` | text                     | facultatif, date locale (`2026-11-04`) d'archivage    |

Archivage (« Supprimer le médicament », `archiveMed`) : `archived_on` = aujourd'hui et le stock est supprimé, l'historique (`med_log`, `intake_log`) est conservé. Refusé si le médicament est dans une prise active. Un médicament archivé n'apparaît plus dans les listes ni dans la détection de doublon (`selectMeds` filtre `archived_on IS NULL`), mais reste lisible par identifiant (`getMedById`) pour l'historique.

Format de `design` (`src/domain/med.ts`) :

```json
{ "shape": "capsule", "size": "medium", "colors": ["#F58FB8", "#FFFFFF"] }
```

- `shape` : `round`, `oval`, `capsule`, `softgel`, `triangle`, `square`. Configuration par forme dans `PILL_SHAPES`.
- `size` : `small`, `medium`, `large`.
- `colors` : toujours 2 couleurs, une par moitié, pour toutes les formes (identiques pour une pilule unie). Une ancienne valeur à 1 couleur est relue comme unie.

### `intake`

| Colonne                     | Type                    | Contraintes                                   |
| --------------------------- | ----------------------- | --------------------------------------------- |
| `id`                        | text (UUID)             | clé primaire                                  |
| `hour`                      | integer                 | obligatoire (0–23)                            |
| `minute`                    | integer                 | obligatoire (0–59)                            |
| `days`                      | text (JSON `Weekday[]`) | obligatoire, ignoré en `monthly`/`cycle`      |
| `frequency`                 | text                    | obligatoire, `"daily"` par défaut             |
| `interval`                  | integer                 | obligatoire, `1` par défaut                   |
| `starts_on`                 | text                    | obligatoire, date locale (`2026-11-02`)       |
| `ends_on`                   | text                    | facultatif, date locale (dernier jour inclus) |
| `cycle_on_days`             | integer                 | facultatif, utilisé en `cycle`                |
| `cycle_off_days`            | integer                 | facultatif, utilisé en `cycle`                |
| `reminder_interval_minutes` | integer                 | obligatoire                                   |
| `sound`                     | text                    | obligatoire, `"beep"` par défaut              |
| `is_archived`               | integer (booléen)       | obligatoire, `false` par défaut               |
| `created_on`                | text                    | obligatoire, date locale (`2026-10-24`)       |
| `archived_on`               | text                    | facultatif, date locale                       |

Une ligne `intake` est une **version** de prise, valable sur `[created_on, archived_on[` (historique exact pour le calendrier) :

- Création : `created_on` = aujourd'hui.
- Archivage : `is_archived` et `archived_on` = aujourd'hui.
- Modification de l'heure, des jours, de la récurrence (`frequency`, `interval`, `starts_on`, `ends_on`, `cycle_on_days`, `cycle_off_days`), des médicaments ou des quantités d'une prise qui a des logs **avant aujourd'hui** (`saveIntake`) : l'ancienne version est archivée, une nouvelle est créée (`created_on` = aujourd'hui, même `starts_on`) et les logs du jour passent sur la nouvelle. Sinon (pas de log passé, ou seuls l'intervalle de rappel ou le son changent) : modification sur place.
- Son des rappels (`sound`) : clé de `NOTIFICATION_SOUNDS` (`src/domain/sound.ts`), c'est-à-dire le nom du fichier sans extension (`chime`), ou `vibration` pour « Vibration seule ». Une valeur inconnue est relue comme `beep` (`toNotificationSound`). « Appliquer à toutes les prises » depuis les réglages (`setAllActiveIntakesSound`) modifie sur place les prises non archivées.
- Récurrence (migration `0003_intake_recurrence`, les prises existantes sont passées en `daily`, `interval` 1, `starts_on` = `created_on`) :
  - `frequency` : `daily` (jours de `days`), `weekly` (jours de `days`, une semaine sur `interval` : 2, 3 ou 4) ou `monthly` (un mois sur `interval` : 1, 2, 3 ou 6).
  - `cycle` (migration `0004_intake_end_and_cycle`) : `cycle_on_days` jours de prise, puis `cycle_off_days` jours de pause, en boucle à partir de `starts_on`. Valeurs nulles relues comme 21 et 7.
  - « Tous les jours » = `daily` avec les 7 jours.
- Date de fin (`ends_on`, migration `0004_intake_end_and_cycle`, nulle pour les prises existantes) : après ce jour, la prise n'est plus prévue (`isIntakeDueOn`). Elle reste active (non archivée) et s'affiche dans la section « Terminées » du Pilulier (`isIntakeEnded`).
  - Relance (`saveIntake`) : une prise terminée dont la date de fin est effacée ou repoussée est toujours versionnée, même sans log passé. La nouvelle version a `created_on` = `starts_on` = aujourd'hui, pour ne pas compter d'oubli entre la fin et la relance.
- Prises prévues un jour D (`getIntakesOfDay`) : en SQL, `created_on ≤ D` et `archived_on` nul ou `> D` ; puis en TypeScript, `isIntakeDueOn(intake, D)` (`src/domain/recurrence.ts`). Une prise archivée aujourd'hui n'apparaît donc plus aujourd'hui.

#### Règle « prise prévue un jour D » (`isIntakeDueOn`, à reproduire en Swift pour le widget)

Calcul sur des dates locales (année, mois, jour), jamais en millisecondes d'heure locale (changements d'heure).

1. D avant `starts_on`, ou après `ends_on` (s'il y en a une) : non prévue.
2. `daily` : jour de la semaine de D dans `days`.
3. `weekly` : semaines du lundi au dimanche. Écart en semaines entre le lundi de la semaine de `starts_on` et le lundi de la semaine de D ; prévue si écart % `interval` = 0 et jour de la semaine de D dans `days`.
4. `monthly` : jour du mois de `starts_on`, ramené au dernier jour du mois si le mois est plus court (31 → 30, 28 ou 29 février). Prévue si D est ce jour et si (écart en mois entre `starts_on` et D) % `interval` = 0.
5. `cycle` : écart en jours entre `starts_on` et D ; prévue si écart % (`cycle_on_days` + `cycle_off_days`) < `cycle_on_days`.

### `intake_med`

| Colonne     | Type    | Contraintes                                         |
| ----------- | ------- | --------------------------------------------------- |
| `intake_id` | text    | → `intake.id`, supprimé avec la prise (`cascade`)   |
| `med_id`    | text    | → `med.id`, suppression d'un médicament lié bloquée |
| `quantity`  | integer | obligatoire                                         |

Clé primaire : (`intake_id`, `med_id`).

### `intake_log`

Historique des prises validées. Une prise archivée garde ses logs.

| Colonne              | Type        | Contraintes                                            |
| -------------------- | ----------- | ------------------------------------------------------ |
| `id`                 | text (UUID) | clé primaire                                           |
| `intake_id`          | text        | → `intake.id`, suppression de la prise bloquée         |
| `expected_intake_at` | text        | obligatoire, jour et heure prévus (`2026-10-14T08:20`) |
| `created_at`         | text        | obligatoire, moment de l'appui (`2026-10-14T09:05`)    |
| `status`             | text        | obligatoire, `"taken"`, `"skipped"` ou `"missed"`      |

`skipped` : non prise volontairement (« Je l'ai ignoré »). `missed` : non prise par oubli (« Je l'ai oublié »). Seul `taken` décompte le stock.

### `med_log`

Prises libres (« Prendre 1 comprimé » depuis la fiche d'un médicament), 1 comprimé par ligne. Un médicament peut être pris plusieurs fois par jour.

| Colonne    | Type        | Contraintes                                          |
| ---------- | ----------- | ---------------------------------------------------- |
| `id`       | text (UUID) | clé primaire                                         |
| `med_id`   | text        | → `med.id`, suppression du médicament bloquée        |
| `taken_at` | text        | obligatoire, moment de la prise (`2026-10-14T15:40`) |

### `stock`

Stock facultatif d'un médicament. Pas de stock = pas de ligne.

| Colonne          | Type    | Contraintes                                                       |
| ---------------- | ------- | ----------------------------------------------------------------- |
| `med_id`         | text    | clé primaire, → `med.id`, supprimé avec le médicament (`cascade`) |
| `quantity`       | integer | obligatoire, comprimés restants, peut être négatif                |
| `box_size`       | integer | obligatoire (1–999)                                               |
| `low_stock_days` | integer | obligatoire, seuil de stock bas en jours (1–30)                   |
