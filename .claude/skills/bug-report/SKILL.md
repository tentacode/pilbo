---
description: Analyse un rapport d'erreur Pilbo reçu par mail (texte complet collé après la commande) : retrouve la source map du build, symbolique la pile, cherche la cause dans le code et propose des pistes de correction. Exemple d'appel : /bug-report <corps du mail>
argument-hint: [texte complet du mail]
disable-model-invocation: true
---

# Analyse d'un rapport d'erreur

Rapport collé :

```
$ARGUMENTS
```

Tout est écrit en français, comme indiqué dans `CLAUDE.md`. Le format du rapport et le fonctionnement du journal sont décrits dans `docs/error_log.md` : le lire d'abord.

Cette commande analyse seulement : ne modifie aucun fichier du projet. Les corrections se font ensuite, après validation.

## Étape 1 : lire le rapport

- Si le rapport est vide ou ne contient pas `---- Rapport technique` (ou `Technical report` en anglais) : demande le texte complet du mail et arrête-toi.
- Relève :
  - la description écrite par la personne, en haut (peut être vide) ;
  - la plateforme (ligne `Device:` : `iOS …` ou `Android …`), la version, le build et la variante (ligne `App: <version> (<build>) <dev|prod>`) ;
  - la dernière erreur (`== Last error ==`) : date, type, écran, message, `Stack:`, `Native reason:` et `Native trace:` s'il y en a, fil d'actions (`Breadcrumbs:`) ;
  - les erreurs plus anciennes (`== Older errors ==`) : même erreur répétée ou erreurs différentes ?
- Sans entrée (`Entries: 0`) : il n'y a que la description et le fil d'actions. Passe directement à l'étape 3.

## Étape 2 : retrouver la vraie pile

Selon la pile :

- **Variante `dev`** (pile en `http://localhost:8081/index.bundle…`) : pas de source map, la pile pointe vers le bundle de Metro. Utilise les noms de fonctions de la pile pour retrouver le code.
- **Variante `prod`** (pile en `main.jsbundle:1:…` ou `index.android.bundle:1:…`) :
  - La source map est `source-maps/<ios|android>-<version>-<build>.map`.
  - Si elle n'existe pas : dis-le clairement (build non archivé, ex. `make build-release` ou `make android-build-release`, ou dossier `source-maps/` perdu) et liste les maps présentes dans `source-maps/`. Continue l'analyse sans la pile, avec le message et le fil d'actions.
  - Sinon : écris les lignes de la pile (sous `Stack:`, jusqu'à la ligne vide ou la section suivante) dans un fichier temporaire hors du dépôt, puis lance `pnpm exec metro-symbolicate <map> < <fichier>`. Si la pile a été tronquée par le rapport (`…`), symbolique ce qui reste.
- **Trace native Android** (`Native trace:`, types `native-crash`, `anr`, `low-memory`) : pas de source map, la trace est déjà lisible (Java/Kotlin, ou parties lisibles d'un tombstone). Cherche les classes et bibliothèques citées (`com.facebook.react`, `expo.modules`, `com.swmansion`, `com.reactnativekeyboardcontroller`…).
- **`unexpected-exit` sans trace** : aucune pile, seulement le fil d'actions et la raison native éventuelle (`signaled`, `user-requested`…).

## Étape 3 : chercher la cause dans le code

- Pars de la pile symboliquée : ouvre les fichiers et lignes cités, en remontant la pile jusqu'au code de Pilbo (`src/…`).
- Croise avec le fil d'actions : écran (`navigation /med`), bouton (`press med-form:submit`, identifiants fixes posés avec `addBreadcrumb`), passage en arrière-plan. Retrouve l'`onPress` correspondant (`grep` sur l'identifiant).
- Croise avec la description de la personne et les erreurs plus anciennes.
- Le message est nettoyé des données de santé (`…` à la place des valeurs, `params: …`) : ne pas chercher à les deviner.
- Si une dépendance est en cause, regarde sa version dans `package.json` et son code dans `node_modules/`.
- N'affirme rien que le code ne confirme pas : distingue ce qui est certain de ce qui est une hypothèse.

## Étape 4 : présenter l'analyse

Réponse courte, en sections :

1. **Résumé** : ce qui s'est passé, en une ou deux phrases (écran précis, action de la personne).
2. **Pile lisible** : les quelques lignes utiles de la pile symboliquée (ou pourquoi il n'y en a pas).
3. **Cause** : la cause trouvée, avec les fichiers et lignes (`chemin:ligne`), et le niveau de certitude (certaine, probable, hypothèse).
4. **Pistes de correction** : une ou plusieurs, de la plus simple à la plus sûre, avec leur impact.
5. **Pour reproduire** : les étapes sur le simulateur, si elles se déduisent du fil d'actions.

Si rien de concluant n'est trouvé : dis-le franchement, explique ce qui manque (source map absente, trace native vide, pile tronquée…) et propose quoi ajouter pour la prochaine fois (ex. un `addBreadcrumb` sur un bouton qui n'en a pas).
