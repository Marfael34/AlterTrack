# Fiche de Suivi - Étape 29 : Centrage des champs au-dessus du clavier et fermeture intempestive des feuilles d'action (web)

**Date :** 30 Novembre 2026
**Version :** `v1.7.2` (PATCH : correction de comportement)
**Branche :** `DEV`
**Statut :** Fait. Typage OK, aucune nouvelle erreur de lint. **Rendu à vérifier sur téléphone** (Android et iOS).

---

## 1. Objectif

Quand on touche un champ de saisie, il se place au centre de la zone visible au-dessus du clavier. Avant ce correctif, le champ restait souvent caché par le clavier.

## 2. Causes identifiées

1. `KeyboardAwareCenteredScrollView` ne centrait que les champs déclarés en `CenteredTextInput`. Seul `AddressFieldAssistant` en utilisait. Tous les autres `TextInput` (connexion, ajout/fiche entreprise, paramètres, profil, aperçu e-mail, date picker) étaient ignorés.
2. Le calcul de la zone visible supposait que, sur Android, l'OS réduit la vue au-dessus du clavier (`adjustResize`). Avec Expo SDK 58, l'edge-to-edge est imposé : la vue n'est plus réduite, la « cible » se trouvait donc derrière le clavier.
3. Les feuilles « Ajouter une action » et « Modifier l'action » utilisaient une `ScrollView` simple, sans centrage. Sur iOS, rien ne les remontait au-dessus du clavier.

## 3. Réalisations techniques

### 3.1 `apps/mobile/src/components/KeyboardAwareCenteredScrollView.tsx`

- Le conteneur écoute `onFocus`. Le focus d'un `TextInput` remonte (bubbling) jusqu'aux vues parentes. On récupère alors le champ actif via `TextInput.State.currentlyFocusedInput()`. **Tous les champs contenus sont désormais centrés**, sans modifier chaque écran.
- Le haut du clavier est donné par `endCoordinates.screenY`. La limite visible est `min(bas du conteneur, haut du clavier)`, ce qui est correct avec ou sans redimensionnement par l'OS.
- La marge basse ajoutée pendant que le clavier est ouvert vaut `hauteur clavier + max(160, moitié de l'espace restant)`. Elle permet de centrer même le dernier champ.
- `CenteredTextInput` reste compatible (double enregistrement sans effet).

### 3.2 Feuilles de saisie

| Fichier | Changement |
|---------|-----------|
| `AddActivityModal.tsx` | `ScrollView` → `KeyboardAwareCenteredScrollView` ; overlay en `KeyboardAvoidingView` (`padding` sur iOS) |
| `EditActivityModal.tsx` | idem |
| `ReferencePointModal.tsx` | overlay en `KeyboardAvoidingView` (`padding` sur iOS) pour que la feuille ne soit plus masquée |

Ce modèle reprend celui déjà utilisé par la modale « Modifier mon profil » (`ProfileScreen`).

### 3.3 Web : la feuille d'action se fermait au clic dans un champ

**Symptôme :** sur la version web, cliquer dans un champ de « Modifier l'action » (historique) fermait la fenêtre. « Ajouter une action » avait le même défaut.

**Cause :** l'overlay était un `TouchableWithoutFeedback onPress={onClose}`. La feuille était protégée par un `TouchableWithoutFeedback onPress={() => {}}`. Mais `TouchableWithoutFeedback` injecte ses gestionnaires dans son enfant direct, ici `SwipeDownSheet`, qui ne les transmet pas : la protection était inopérante. Sur le web, react-native-web déclenche `onPress` sur le premier ancêtre pressable qui reçoit le `click`. Le clic dans un champ remontait donc jusqu'à l'overlay.

**Correction (`AddActivityModal.tsx`, `EditActivityModal.tsx`) :** le fond est désormais un `Pressable` en `absoluteFill`, **frère** de la feuille et non plus son parent. Les clics dans la feuille ne l'atteignent plus. Toucher le fond hors de la feuille ferme toujours la fenêtre. Ce fond porte le libellé accessible « Fermer la fenêtre ».

### 3.4 `apps/mobile/app.json`

`version` passe à `1.7.2`.

## 4. Contrôles

| Contrôle | Résultat |
|----------|----------|
| `npx tsc --noEmit -p apps/mobile` | OK, aucune erreur |
| `npx eslint` sur les 4 fichiers modifiés | 11 erreurs, **identiques avant et après** (`no-unescaped-entities`, `set-state-in-effect`, `immutability`, déjà présentes) |
| `npx expo export -p web` | OK, bundle web généré |
| Test sur appareil Android / iOS et dans le navigateur | **Non exécuté** (impossible depuis cet environnement) |

Aucun test automatisé n'existe côté mobile pour ce comportement. Le centrage dépend des mesures natives et doit être vérifié à la main.

## 5. Vérification manuelle à faire

1. `npm start` dans `apps/mobile`, puis ouvrir l'app sur le téléphone.
2. Connexion : toucher e-mail puis mot de passe → chaque champ arrive au milieu de l'espace au-dessus du clavier.
3. Ajouter une entreprise : toucher les champs du bas (notes, adresse) → centrés.
4. Fiche entreprise → « Ajouter une action » : toucher « Notes ou compte-rendu » → visible et centré.
5. Paramètres, profil, aperçu e-mail : même contrôle.
6. Passer d'un champ à l'autre sans fermer le clavier → le nouveau champ se recentre.
7. **Web** : fiche entreprise → historique → modifier un événement → cliquer dans « Titre » et « Notes » : la fenêtre reste ouverte. Cliquer sur le fond sombre la ferme. Même contrôle sur « Ajouter une action ».

## 6. Hors périmètre / points suivants

- `ServerConfigModal`, barres de recherche de l'accueil et de la carte : champs en haut d'écran, jamais masqués. Non modifiés.
- Les erreurs de lint existantes (apostrophes non échappées, `setState` dans des effets) pourront être traitées dans une étape dédiée.
