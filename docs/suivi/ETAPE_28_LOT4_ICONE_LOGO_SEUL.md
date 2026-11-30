# Fiche de Suivi - Étape 28 : Lot 4 du cahier des charges — Icône de l'app avec le logo seul

**Date :** 28 Novembre 2026
**Version :** `v1.7.0` (MINOR : nouvelle évolution visuelle, nouveau module natif `expo-splash-screen`)
**Branche :** `DEV`
**Référence :** `cahier-des-charges-altertrack_maj.md`, évolution #4
**Statut :** Fait. Typage et bundle OK. **Nouveau build natif (APK) obligatoire.** Rendu sur téléphone à vérifier.

---

## 1. Objectif

L'icône de l'app ne montre que le symbole du logo AlterTrack, sans le texte, sur un fond uni. Le splash screen reprend le même symbole.

## 2. Réalisations techniques

### 2.1 Génération des visuels : `scripts/generate-icons.js`

Source : `apps/mobile/assets/logo.png`. Le script découpe le symbole (colonnes 0 à 500, avant le texte « AlterTrack »), le rogne, puis produit tous les fichiers. Relançable : `node scripts/generate-icons.js`.

| Fichier | Taille | Contenu | Exigence |
|---------|--------|---------|----------|
| `icon.png` | 1024×1024, **sans canal alpha** | Symbole sur fond `#0B0F19` | EF-4.1, EF-4.3 iOS |
| `ios-icon-dark.png` | 1024×1024, transparent | Symbole en couleur (iOS 18+, mode sombre) | EF-4.3 |
| `ios-icon-tinted.png` | 1024×1024, transparent | Symbole en niveaux de gris (iOS 18+, mode teinté) | EF-4.3 |
| `android-icon-foreground.png` | 432×432, transparent | Symbole de 200 px de large | EF-4.3 Android |
| `android-icon-monochrome.png` | 432×432, transparent | Silhouette blanche (icônes à thème, Android 13+) | EF-4.3 |
| `splash-icon.png` | 1024×1024, transparent | Symbole de 500 px de large | EF-4.4 |
| `favicon.png` | 48×48 | Symbole (version web) | — |

L'arrière-plan Android est une couleur unie (`backgroundColor: #0B0F19`). Aucun fichier n'est nécessaire.

### 2.2 `apps/mobile/app.json`

- `android.adaptiveIcon.monochromeImage` ajouté ;
- `ios.icon` passe en variantes `light` / `dark` / `tinted` ;
- plugin `expo-splash-screen` : fond `#0B0F19`, image `splash-icon.png`, largeur 200 ;
- `version` passe à `1.7.0`.

### 2.3 Dépendances (`apps/mobile`)

- `expo-splash-screen` ~58.0.15 (matrice SDK 58). C'est un **module natif**.
- Outillage : `eslint` ^9, `eslint-config-expo` ~58.0.4, `eslint.config.js` (configuration plate Expo) et le script `npm run lint` (`expo lint`).

### 2.4 Correctif inclus (prévu en v1.6.1, voir étape 27 §9)

Le commentaire de `apps/mobile/.env.example` cite les vraies commandes de lancement.

## 3. Contrôles

| Contrôle | Résultat |
|----------|----------|
| Dimensions et canal alpha des 7 fichiers (sharp) | ✅ `icon.png` sans alpha, les autres transparents |
| Zone de sécurité Android : pixels du premier plan hors du cercle central de 66 dp (264 px sur 432) | ✅ 0 pixel |
| Contrôle visuel : icône iOS, sombre, teintée, monochrome, splash | ✅ symbole seul, sans texte |
| `npx tsc --noEmit` (mobile) | ✅ |
| `npx expo config` (icônes, monochrome, splash, version 1.7.0 résolus) | ✅ |
| `npx expo install --check` | ✅ « Dependencies are up to date » |
| `npx expo export -p web` | ✅ |
| `npm run lint` (mobile) | ❌ **90 erreurs et 31 avertissements, tous dans du code existant** (voir §4) |

**Non exécutés :**
- build natif (APK, iOS) et `expo prebuild` ;
- rendu réel sur téléphone : formes d'icône Android (cercle, carré arrondi, goutte), icônes à thème, mode sombre et mode teinté iOS, splash.

## 4. Dette révélée par ESLint (pas corrigée dans cette étape)

ESLint n'avait jamais tourné sur l'app mobile. Il remonte des problèmes dans du code existant, aucun dans les fichiers de cette étape :

| Règle | Nombre | Nature |
|-------|--------|--------|
| `react/no-unescaped-entities` | 47 E | Apostrophes françaises dans le JSX : cosmétique |
| `react-hooks/set-state-in-effect` | 22 E | `setState` synchrone dans des `useEffect` |
| `react-hooks/refs` | 13 E | Lecture de refs pendant le rendu |
| `react-hooks/immutability` | 7 E | Ex. `handleMessage` utilisé avant sa déclaration (`CompanyMapView.tsx`) |
| `react-hooks/purity` | 1 E | Appel impur pendant le rendu |
| `no-unused-vars`, `exhaustive-deps`, `array-type` | 31 W | Variables inutilisées, dépendances de hooks, style |

La CI (`build-apk.yml`) ne lance pas ce lint. Rien n'est bloqué. Une refactorisation de cette taille ne doit pas être mélangée à un changement visuel (Règles §13). Elle est proposée comme étape séparée.

## 5. Suite du planning

1. Build APK, puis recette sur téléphone : lots 1 à 4 du cahier des charges (§8, « Recette »).
2. Étape dédiée : remise à zéro du lint mobile, puis ajout de `lint` à la CI.
3. Nettoyage possible : `assets/android-icon-background.png` et `assets/logo-trimmed.png` ne sont plus référencés (`logo-trimmed.png` est identique à `logo.png`).

## 6. Proposition de commit

```bash
git add . && git commit -m "v1.7.0 feat: icône de l'app avec le logo seul (adaptative, monochrome, variantes iOS 18) et splash cohérent" && git tag v1.7.0 && git push && git push --tags
```

## 7. Correctif v1.7.1 : avertissement `BackHandler` sur web

**Constat :** sur la version web, la console affiche « BackHandler is not supported on web and should not be used. » L'écouteur du bouton retour matériel (`RootNavigator.tsx`, onglets Carte / Profil → Candidatures, EF-3.4) était branché sur toutes les plateformes.

**Correction :** l'écouteur n'est installé que si `Platform.OS === 'android'`, seule plateforme qui a un bouton retour matériel. Rien ne change sur Android. Sur iOS et sur web, rien n'était intercepté de toute façon.

**Contrôles :** `npx tsc --noEmit` ✅, `npx eslint src/navigation/RootNavigator.tsx` ✅. La disparition de l'avertissement dans le navigateur et le retour Android sur téléphone n'ont pas été vérifiés.

**Version :** `app.json` passe à `1.7.1`.

```bash
git add . && git commit -m "v1.7.1 fix: bouton retour matériel limité à Android (avertissement BackHandler sur web)" && git tag v1.7.1 && git push && git push --tags
```
