# Assistant de création d'une prise

Créer une prise doit être plus simple : un assistant en 3 étapes remplace la modale Prise pour la création. On en profite pour ajouter la date de fin d'un traitement et la récurrence « Cycle ».

Design : https://claude.ai/artifact/Pp4ZGPUqBHowk9Ea3e2FLz (5 écrans). Les écarts avec le design sont listés ci-dessous.

## Décisions

### Général

- L'assistant sert seulement à **créer** une prise. Il s'ouvre depuis le bouton « + » de l'écran Pilulier et depuis son état vide.
- C'est une modale (`Sheet`) avec « Nouvelle prise » comme titre, « Annuler » à droite, et « Retour » à gauche à partir de l'étape 2. Pas de bouton crayon.
- Progression : barre en 3 segments (masquée aux lecteurs d'écran) + « Étape X sur 3 ». L'étape est annoncée dans le titre accessible.
- Abandon : comme aujourd'hui, le dialogue d'abandon s'affiche dès qu'un choix a été fait, à n'importe quelle étape (« Annuler » ou glisser la modale vers le bas). Sans rien de saisi, la modale se ferme directement.
- Un seul brouillon pour tout l'assistant (`useIntakeDraft`), enregistré à la fin avec `saveIntake`.

### Étape 1 · « Quels médicaments ? »

- Sous-titre : « Ceux que vous prenez au même moment. »
- Liste des médicaments à cocher (pilule, nom, dosage, détail). Quand on coche un médicament, sa ligne « Combien ? » apparaît avec un compteur −/+ (1 par défaut). L'unité suit la forme du médicament.
- « Nouveau médicament » ouvre l'écran Médicament existant (`useAddMedHref`), puis revient à l'étape 1 avec le médicament coché et sa quantité à 1.
- Bouton du footer : « Continuer avec N médicament(s) » (pluriel i18n), visible seulement si au moins un médicament est coché.
- État vide (aucun médicament dans l'app) : illustration, « Aucun médicament pour l'instant », texte rassurant, bouton central « Nouveau médicament ». Pas de footer.
- Hors périmètre : la recherche dans la liste.

### Étape 2 · « Quand les prenez-vous ? »

- Sous le header, rappel des médicaments choisis : badges en **texte seul** (fond blanc, bordure, ex. « Lithium 2 × »), sans bouton ni crayon.
- **Heure** : le composant existant `IntakeTimeRow` (natif iOS / Android), même heure préremplie qu'aujourd'hui.
- **Rythme** : une ligne avec un chevron affiche le résumé (ex. « Tous les jours », « Le 2 de chaque mois ») et « Prochaine : … » pour les récurrences personnalisées. Elle ouvre le **drawer Rythme**.
- **Jusqu'à quand ?** : ligne « Pas de date de fin » par défaut, aide « Utile pour un traitement court, comme un antibiotique. » Voir « Date de fin ».
- Bouton du footer : « Continuer ».

### Drawer « Rythme »

- Drawer par-dessus l'étape (ou la modale Prise), sans changer le compteur d'étapes. Choix radio, avec un exemple sous chaque option :
  - **Tous les jours** : s'applique et ferme le drawer en un tap.
  - **Certains jours de la semaine** (ex. lundi, mercredi et vendredi) : `daily` avec des jours choisis.
  - **Toutes les X semaines** (ex. lundi et mardi, toutes les 2 semaines) : `weekly`.
  - **Tous les X mois** (ex. le 1er, tous les 3 mois) : `monthly`.
  - **Cycle** (ex. 20 jours, suivis de 5 jours de pause) : nouveau.
- Les options avec un chevron ouvrent l'écran de réglage du rythme choisi : l'écran « Quand prendre mes médicaments » existant, **sans** son contrôle segmenté Jour / Semaine / Mois, puisque le rythme est choisi dans le drawer. Le retour applique les choix au brouillon (comme aujourd'hui).
- Le drawer remplace le segmenté « Tous les jours | Personnalisé » de la modale Prise.

### Récurrence « Cycle »

- Écran de réglage empilé, comme les autres rythmes :
  - Encadré récapitulatif (ex. « 20 jours de prise, puis 5 jours de pause », « À partir du … »).
  - « Jours de prise » et « Jours de pause » : compteurs −/+ (minimum 1).
  - Date de début : le calendrier maison existant (`StartDatePicker`). Le cycle démarre ce jour-là par une période de prise.
  - Aperçu des prochains jours de prise et de pause, masqué aux lecteurs d'écran au profit d'un libellé de groupe (comme l'aperçu des semaines).
- Le cycle se répète jusqu'à la date de fin, ou indéfiniment.
- Écran sans design : à valider, ou à faire dessiner, avant l’implémentation.

### Date de fin

- Un appui sur « Jusqu'à quand ? » déplie le calendrier maison (même composant que « À partir du »). Les jours avant la date de début sont grisés. Un bouton « Pas de date de fin » efface la date.
- Le dernier jour est inclus. Ensuite, la prise ne sonne plus et n'apparaît plus dans Aujourd'hui.
- Elle s'affiche dans l'aperçu de l'étape 3 et sur la carte de l'écran Pilulier (« Jusqu'au 12 décembre »).
- **Écran Pilulier** : les prises terminées passent dans une section « Terminées », en bas. Depuis cette section, on peut les relancer (en changeant ou en effaçant la date de fin dans la modale Prise) ou les supprimer.
- **Relancer** une prise terminée crée une nouvelle version (`saveIntake`) dont la date de début est **aujourd'hui**, pas sa date de création. Les jours entre la fin et la relance ne comptent pas comme des oublis dans le calendrier.
- Rappels, prévisions et alertes de stock, calendrier : rien après la date de fin.

### Étape 3 · « Tout est bon ? »

- Sous-titre : « Voici votre prise telle qu'elle apparaîtra chaque jour. »
- Aperçu de la carte avec le vrai composant de carte de prise (heure, résumé du rythme, date de fin si elle est définie, médicaments et quantités).
- **Supprimée** par rapport au design : la liste « Médicaments / Heure / Jours / Fin du traitement ». On corrige avec « Retour ».
- « Options facultatif » : Répéter le rappel (`ReminderIntervalField`) et Son (`IntakeSoundField`), avec les valeurs par défaut actuelles. Aide : « Déjà réglées pour vous. Modifiables à tout moment. »
- Bouton du footer : « Créer la prise » (icône check). La prise est enregistrée et l'assistant se ferme.

### Modale Prise (modification)

Alignement léger sur l'assistant :

- Ordre : Médicaments, Heure, Rythme, Jusqu'à quand ?, Répéter le rappel, Son, puis « Supprimer cette prise ».
- La ligne « Rythme » (drawer) remplace le segmenté « Tous les jours | Personnalisé ».
- Ajout de la ligne « Jusqu'à quand ? ».
- Les autres composants restent ceux d'aujourd'hui.

### Données

- Table `intake` :
  - `frequency` gagne la valeur `cycle`.
  - Nouvelles colonnes `cycle_on_days` et `cycle_off_days` (entiers, utilisés seulement en `cycle`).
  - Nouvelle colonne `ends_on` (date locale, nullable).
  - Colonnes simples, lisibles depuis Swift (futur widget).
- Migration : prises existantes → `ends_on` NULL. Elle doit conserver les données des testeurs (règle de la migration « en cours »).
- `isIntakeDueOn` et `nextDueDate` (`src/domain/recurrence.ts`) prennent en compte le cycle et la date de fin.
- Mettre à jour la section Schéma de `docs/database.md` (et `docs/notifications.md` si besoin).

### Accessibilité

- Libellés, rôles et états corrects : cases à cocher des médicaments, compteurs (« Ajouter un comprimé de Lithium »), radios du drawer, lignes avec chevron (« Rythme : tous les jours »).
- Dynamic Type / taille de police jusqu'à 2,0× : bouton « Continuer avec N médicaments », badges et footer sans chevauchement sur l'iPhone 12 mini.
- Zones tactiles d'au moins 44 pt.

### Hors périmètre

- Recherche dans la liste des médicaments.
- Assistant pour la modification d'une prise.
- Durée « Pendant X jours » (on choisit une date de fin).
- « 1 jour sur N ».

### Assurance qualité

- Tests Jest : cycle (jours prévus, prochaine prise, résumés), date de fin (rappels, stock, calendrier, section « Terminées »), relance à partir d'aujourd'hui, migration, étapes de l'assistant.
- Flows Maestro : créer une prise via l'assistant (cas simple, cycle, avec date de fin), état vide.
