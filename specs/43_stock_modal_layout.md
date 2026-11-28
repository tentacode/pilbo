# Modale Stock : boutons − et + dans la carte de résumé

## Contexte

Sur un petit iPhone (12 mini), dans la modale Stock (ouverte depuis la carte Stock de l'écran détail Médicament), le champ « Taille d'une boîte » est sous la ligne de flottaison : on ne voit pas qu'on peut changer la taille de la boîte. La section « Corriger le nombre » prend aussi beaucoup de place.

## Décisions

- Les boutons − et + vont dans la carte de résumé, de chaque côté du grand nombre (comme « Modifier l'objectif » d'Apple Fitness).
- La section « Corriger le nombre » est supprimée.
- Le bouton s'appelle toujours « Ajouter une boîte » (plus « Ajouter une boîte de 28 »), et la ligne « Taille d'une boîte » est juste en dessous.
- Le seuil « Me prévenir à » reste réglé pour chaque médicament (prérempli avec le réglage global, voir `specs/15_stocks.md`), sans changement.

## Disposition (modale Stock, de haut en bas)

1. En-tête du médicament : inchangé.
2. Carte de résumé :
   - une ligne centrée : bouton −, grand nombre, bouton + ; « comprimés » est sous le nombre ;
   - on touche le grand nombre pour le saisir au clavier (pavé numérique, texte sélectionné au focus, de 0 à 9999), ce qui remplace l'ancien champ ;
   - en dessous : l'étiquette « Stock bas » / « Suffisant », l'autonomie, puis la barre de progression ;
   - fond alerte et nombre en rouge quand le stock est bas : inchangé.
3. Bouton « Ajouter une boîte » (secondaire, grande taille, icône +), désactivé si la taille de boîte est invalide.
4. Ligne « Taille d'une boîte », avec son message d'erreur.
5. Section « Stock bas » (« Me prévenir à »), seulement si le médicament fait partie d'une prise active : inchangée.
6. « Ne plus suivre le stock » : inchangé.

## Accessibilité

- La carte n'est plus un seul élément regroupé. Ordre de lecture :
  1. bouton « Un comprimé de moins » ;
  2. champ « Comprimés restants » ;
  3. bouton « Un comprimé de plus » ;
  4. statut et autonomie, regroupés en un seul élément.
- Zones tactiles d'au moins 44 pt. Les boutons sont désactivés aux bornes.
- Dynamic Type à 2,0× sur le 12 mini : la ligne « − nombre + » ne doit pas déborder.

## Hors périmètre

- Le réglage global « Stock bas par défaut » et le seuil par médicament.
- Aucune migration.
- Les autres écrans de stock (liste, détail Médicament).
