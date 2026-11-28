# Spec 43 — Modale Stock : boutons − et + dans la carte de résumé

## Contexte

Mettre les boutons − et + dans la carte de résumé de la modale Stock, supprimer la section « Corriger le nombre » et remonter « Taille d'une boîte » sous le bouton « Ajouter une boîte ». Spec et décisions : `specs/43_stock_modal_layout.md`.

Fichiers concernés :

- `src/features/stocks/StockEditScreen.tsx` et `.styles.ts`, `StockEditScreen.spec.tsx`
- `src/features/stocks/components/StockSummaryCard.tsx` et `.styles.ts`
- `src/design-system/components/Stepper/Stepper.tsx` (réutilisation de `StepperButton` et `StepperInput`)
- `src/shared/i18n/locales/{fr,en}/stocks.json`

## Étapes

- [x] 1. Créer la spec `specs/43_stock_modal_layout.md`.
- [x] 2. Créer ce plan.
- [x] 3. `Stepper.tsx` : exporter `StepperButton` et `StepperInput`, et permettre de passer un style au champ (grand nombre). Pas de nouvelle logique.
- [x] 4. Nouveau composant `src/features/stocks/components/StockQuantityStepper.tsx` (et `.styles.ts`) : bouton −, `StepperInput` en `bigNumber` avec l'unité dessous, bouton +, bornes `STOCK_QUANTITY`.
- [x] 5. `StockSummaryCard` :
  - nouvelle prop `onQuantityChange` ;
  - le stepper en haut, l'étiquette de statut en dessous ;
  - retirer `accessible` sur la carte ;
  - regrouper le statut et l'autonomie.
- [x] 6. `StockEditScreen` :
  - supprimer « Corriger le nombre » ;
  - libellé fixe « Ajouter une boîte » ;
  - « Taille d'une boîte » sous le bouton ;
  - section « Stock bas » seulement si `hasThreshold` (le titre « Boîte » disparaît).
- [x] 7. i18n : retirer « Corriger le nombre » et « Ajouter une boîte de {{boxSize}} », puis lancer `make i18n-extract`.
- [x] 8. Tests Jest :
  - `StockEditScreen.spec.tsx` : libellés, +/− dans la carte, saisie au clavier, taille de boîte ;
  - un test pour `StockQuantityStepper`.
- [x] 9. `make tests` au vert.
- [x] 10. Vérification sur le simulateur iOS (taille d'un 12 mini ou SE) :
  - « Taille d'une boîte » visible sans défiler ;
  - +/− et saisie au clavier ;
  - « Ajouter une boîte » ;
  - stock bas en rouge ;
  - Dynamic Type au maximum.
