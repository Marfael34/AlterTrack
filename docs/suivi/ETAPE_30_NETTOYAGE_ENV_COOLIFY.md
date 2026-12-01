# Fiche de Suivi — Étape 30 : Nettoyage des variables d'environnement (déploiement Coolify)

**Date :** 1er décembre 2026
**Statut :** ✅ Terminée (vérification Docker non exécutée, voir §3)

## 1. Objectif

Ne garder dans `.env` et `.env.example` (racine) que les variables réellement lues, avant le déploiement sur un serveur Coolify.

## 2. Réalisé

- `.env.example` réécrit : seules restent `NODE_ENV`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `API_KEY`, `JWT_SECRET`, et en optionnel `GEMINI_API_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`. Les secrets sont vides et la commande pour les générer est indiquée.
- Variables retirées, car construites par docker-compose ou non lues par le serveur : `PORT`, `UPLOAD_DIR`, `POSTGRES_PORT`, `DATABASE_URL`, `DIRECT_URL`, `JWT_EXPIRES_IN`, `CORS_ORIGINS` (valeur par défaut correcte) et `EXPO_PUBLIC_API_URL` (build mobile uniquement).
- `.env` local (non versionné) : mêmes variables retirées, valeurs existantes conservées à l'identique.

## 3. Tests

- Comparaison automatique des valeurs conservées dans `.env` avant et après : identiques.
- ❌ `docker compose config` **non exécuté** : Docker n'est pas disponible dans la distribution WSL.

## 4. Décisions

- `JWT_SECRET` est obligatoire en production : sans lui, l'API réutilise `API_KEY` comme secret JWT.
- `APK_DOWNLOAD_URL`, `APK_FILE_PATH`, `GITHUB_REPO` et `GITHUB_TOKEN` ne sont pas transmis par `docker-compose.prod.yml` : inutile de les mettre dans Coolify tant que le compose ne les passe pas.

## 5. Suite

- Dans Coolify : remplacer les valeurs d'exemple (`API_KEY`, `JWT_SECRET`, `POSTGRES_PASSWORD`), supprimer les variables retirées ici et confirmer le mode de déploiement (Docker Compose ou Dockerfile seul).
