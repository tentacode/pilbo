# Accessibilité : points d'amélioration RAAM / WCAG

Audit rapide (code + contrastes), à compléter par des tests manuels. Hors périmètre : mode paysage (spec dédiée).

## Non-conformités probables

### 1. Libellé visible absent du nom accessible (WCAG 2.5.3, niveau A ; RAAM Composants)

- Écran Aujourd'hui, cartes de prise (en retard, prochaine) : le bouton affiche « Je l'ai pris » mais son nom accessible est « Prendre la prise de 12:20 » (`formatTakeAccessibilityLabel`, `features/today/utils/formatters.ts`). Avec Contrôle vocal (iOS) ou Voice Access (Android), dire « Toucher Je l'ai pris » ne marche pas.
- Correction : commencer par le texte visible, ex. « Je l'ai pris, prise de 12:20 » (comme « Pas pris, prise de 12:20 », déjà correct).
- Passer en revue les autres `accessibilityLabel` qui diffèrent du texte visible (réglages, modale Médicament, modale Prise).

### 2. Erreur de champ portée par `accessibilityHint` (WCAG 3.3.1, 4.1.2 ; RAAM Formulaires)

- `TextField` (champ Nom de la modale Médicament) et `BoxSizeInput` (modale Stock) : l'erreur n'est lue qu'une fois (annonce), puis seulement en indication. Si « Indications » est désactivé dans VoiceOver, revenir sur le champ ne dit plus qu'il est en erreur.
- Correction : intégrer l'erreur au nom accessible du champ (ex. « Nom, erreur : Indiquez le nom du médicament. »).

### 3. Déclaration d'accessibilité absente (RAAM Documentation)

- Le RAAM (comme le RGAA) attend une déclaration : niveau de conformité, non-conformités connues (ex. orientation), dérogations, technologies testées, date, contact.
- Proposition : page « Accessibilité » sur le site vitrine (FR/EN, `website/src/pages/`), lien depuis l'écran Réglages et la fiche des stores. Le contact existe déjà (ligne « Envoyer un retour »).

## Points à arbitrer

### 4. Plafonds de taille de texte (WCAG 1.4.4 ; RAAM Présentation)

- `maximumFontScale` (`design-system/tokens.ts`) : titres d'écran ×1,1 (34 → 37 pt), barre d'onglets ×1,5 avec `adjustsFontSizeToFit` (le texte peut encore rétrécir), grilles calendrier / aperçu de la semaine ×1,6. WCAG demande 200 %.
- Titres : déjà grands, plafond défendable, mais à mentionner dans la déclaration.
- Barre d'onglets : activer la loupe de contenu iOS (`accessibilityShowsLargeContentViewer` + `accessibilityLargeContentTitle`), comme la barre d'onglets native, au lieu de seulement réduire le texte.

### 5. État des boutons radio incohérent (WCAG 4.1.2 ; RAAM Composants)

- `SoundOption` utilise `checked`, les autres radios (`ShapeOption`, `ColorHalfOption`, `ColorSwatch`, `SegmentedControl`) utilisent `selected`. Pour le rôle `radio`, TalkBack attend `checked` (« coché / non coché »). Harmoniser sur `checked`.
- Sélecteur de jours (modale Récurrence, `DayButton`) : sélection multiple en `button` + `selected`. `checkbox` + `checked` serait plus juste.

### 6. Contraste non textuel (WCAG 1.4.11 ; RAAM Couleurs)

- Indicateur d'étape de l'onboarding : points inactifs `stepIndicatorInactive` à 1,49:1 (clair) et 2,12:1 (sombre), minimum 3:1. Impact faible (le point courant est plus large, et le lecteur d'écran lit « Étape 2 sur 4 »). Foncer le token et l'ajouter aux `GRAPHIC_PAIRS` de `tokens.spec.ts`.

## À vérifier manuellement

- **Geste d'échappement VoiceOver** (Z à deux doigts) : seul `ActionSheet` gère `onAccessibilityEscape`. Vérifier sur les modales `Sheet` (ex. modale Médicament, modale Prise) et `Dialog` ; sinon, brancher sur l'action du bouton gauche (avec la confirmation d'abandon).
- **Retour du focus** (WCAG 2.4.3) après la fermeture d'une modale ou d'un `Dialog` : le focus doit revenir sur l'élément qui l'a ouvert.
- **Parcours complets** VoiceOver et TalkBack : onboarding, valider une prise, ajouter un médicament et une prise, Stock, Calendrier, Réglages.
- **Texte au maximum** (Dynamic Type AX5 sur iPhone 12 mini, police ×2,0 sur le S9) : textes coupés ou superposés.
- **Clavier externe / Contrôle de sélection** : tous les éléments atteignables, focus visible.
