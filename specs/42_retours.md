# Différents retours

Une liste de différents retours que j'ai eu des testeurs.

## Ajouter un médicament lors de la première prise

À la création d'une prise, s'il n'y a aucun médicament de créé, il faudrait directement aller à l'écran de création d'un médicament sans passer par la liste. À l'inverse, s'il y a au moins un médicament, on passera forcément par la liste (comme actuellement).

## Bug sur les onglets

Quand on clique sur un onglet depuis un écran lié à un autre onglet, on doit toujours revenir à la racine de cet onglet.

Exemple d'un comportement actuel :

- Depuis Aujourd'hui, aller dans le calendrier.
- Cliquer sur l'onglet Pilulier.
- Cliquer sur « Aujourd'hui ».
- On est toujours sur le calendrier au lieu d'être sur « Aujourd'hui ».

J'aimerais ton avis sur les problèmes que ça pourrait engendrer de changer le comportement actuel, et sur l'intérêt de changer le comportement d'un point de vue UX.

## Sélecteur de récurrence

Quand on sélectionne « Mois, 1 mois sur 6 », seulement deux mois sont affichés, on croit que la récurrence marchera uniquement sur l'année en cours. Il faudrait afficher au minimum 4 lignes dans tous les cas (quelle que soit la récurrence). Je ne sais pas si c'est nécessaire ou si on a la place d'ajouter en plus un petit commentaire explicatif comme quoi ce n'est qu'une preview. Cet écran sera probablement un écran à part dans le futur.

## Désactiver les vibrations des notifications

On m'a demandé s'il était possible de supprimer les vibrations des notifications. Premièrement, est-ce que c'est possible avec la lib expo ? Deuxièmement, est-ce que ça fait sens au niveau UX ? Si oui, on rajoutera un toggle dans la partie « Notifications » des réglages.

## Espace d'affichage dans la notification

On m'a dit que sur deux lignes avec des « … » c'est compliqué de savoir quels médicaments sont dans la prise, et on m'a proposé de mettre chaque médicament sur une ligne. Je pense que le fonctionnement actuel est ok, et je crois qu'on est limité à deux lignes de toute façon, preneur de ton avis UX et faisabilité.

## Bouton « Supprimer » quand on veut éditer une prise réalisée

On peut modifier l'heure et le statut d'une prise « réalisée » dans l'écran Aujourd'hui. Le bouton « Supprimer » prête apparemment à confusion. Il faudrait soit trouver un wording différent, soit avoir un paragraphe d'explication (je crois qu'on a pas mal de place). On m'a aussi demandé d'avoir un raccourci en « long press », mais je pense que ce n'est pas nécessaire pour une action qui doit être rare.

## Décisions

### Ajouter un médicament lors de la première prise

- Modale Nouvelle prise, bouton « Ajouter un médicament » : s'il n'y a aucun médicament (même source que la liste `/intake/med-picker`, `useAllMeds`), il ouvre directement la modale Nouveau médicament (`/intake/med`). Sinon, la liste comme aujourd'hui.
- Stock : rien à faire. La modale Stock s'ouvre seulement depuis la carte Stock de l'écran détail Médicament, pour un médicament déjà choisi, et le bouton « Nouveau médicament » de l'onglet Médicaments ouvre déjà directement la modale Nouveau médicament.

### Bug sur les onglets

- On garde le fonctionnement actuel : changer d'onglet garde l'état de l'onglet (convention iOS), et un 2e appui sur l'onglet actif ramène déjà à sa racine (la pile d'Expo Router écoute `tabPress`). Rien à coder.

### Sélecteur de récurrence

- Cause : la liste « Prochaines prises » (écran « Quand prendre mes médicaments », rythme Mois) demande déjà 4 dates, mais `nextDueDates` (`src/domain/recurrence.ts`) ne cherche que sur 400 jours (`SEARCH_LIMIT_DAYS`) : « 1 mois sur 6 » ne donne que 2 ou 3 dates.
- Correction : la limite de recherche dépend du nombre de dates demandées et de l'intervalle, pour toujours obtenir 4 dates. L'aperçu en semaines affiche déjà 4 lignes.
- Pas de phrase explicative en plus.

### Désactiver les vibrations des notifications

- Rien à faire, pas de toggle.
- Faisabilité : sur Android, possible par canal (`enableVibrate: false`, avec de nouveaux identifiants de canal). Sur iOS, aucune API ne coupe la vibration d'une notification locale : avec un son, l'iPhone vibre selon Réglages > Sons et vibrations ; sans son, il ne vibre pas. Seul « ni son ni vibration » serait possible.
- UX : un rappel de médicament totalement muet est risqué, et les réglages du système (canaux de notification Android, Sons et vibrations iOS) couvrent déjà ce besoin.

### Espace d'affichage dans la notification

- On garde le format actuel du texte du rappel de prise (médicaments séparés par des virgules).
- Faisabilité d'une ligne par médicament : possible sur les deux systèmes, mais iOS coupe après environ 4 lignes, et Android replié n'afficherait que le premier médicament. Les virgules montrent plus de médicaments sans déplier.

### Bouton « Supprimer » quand on veut éditer une prise réalisée

- Modale « Prise de HH:MM » (ouverte depuis une prise validée de l'écran Aujourd'hui ou d'un jour passé), champ « Statut » : l'option « Supprimer » devient « Effacer ».
- Quand « Effacer » est choisie sur une prise qui avait un statut, phrase d'aide sous le champ :
  - jour passé : « Ce que vous aviez noté sera effacé. La prise sera affichée comme non prise. »
  - aujourd'hui : « Ce que vous aviez noté sera effacé. La prise pourra de nouveau être modifiée. »
- On garde « Effacer » (et pas « Non prise ») sur un jour passé : une prise sans statut s'y affiche comme « Oubliée » (badge « Non prise », jour « Non pris » dans le calendrier), les deux options sembleraient identiques.
- Pas de raccourci en appui long.
