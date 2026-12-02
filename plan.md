# Plan — mode de test local MadaMove

## Approche

Conserver l’application React/Vite, la carte, le calcul d’itinéraire, le tarif et les champs du formulaire existants. L’étape intermédiaire reste cachée par défaut : un bouton « Ajouter une étape » révèle le champ, qui peut ensuite être retiré.

Pour les tests, remplacer temporairement l’écran d’authentification par une sélection de pseudo et de rôle (« Client », « Chauffeur », « Admin »). Enregistrer le profil de test dans `localStorage`; créer et mettre à jour les courses de test dans le même stockage local afin que le tableau chauffeur et le tableau admin consultent les mêmes demandes dans ce navigateur. N’effectuer aucune lecture ou écriture Supabase depuis les vues de test. Permettre de changer de profil pour tester les espaces.

Ce fonctionnement n’est pas une sécurité : chaque visiteur peut choisir le rôle Admin, les données ne sont pas partagées entre appareils et elles peuvent être modifiées dans le navigateur. Ne pas activer ou appliquer de migration Supabase de sécurité pendant cette phase. La connexion, les permissions côté serveur et le stockage partagé devront être réintroduits avant la mise en production.

## Structure

- `client/src/App.tsx` : routes publiques, chauffeur, admin et 404.
- `client/src/pages/Home.tsx` : choix du profil de test et rendu des espaces selon la route/le rôle.
- `client/src/lib/demoData.ts` : types et stockage navigateur du profil, des courses et des mises à jour.
- `client/src/components/RideRequestFormMap.tsx` : demande de course avec étape facultative, itinéraires et tarif; écrit en stockage local pour les tests.
- `client/src/components/DriverDashboardDemo.tsx` : tableau chauffeur local, disponibilité et acceptation des demandes.
- `client/src/components/AdminDashboard.tsx` : indicateurs et liste des courses locales en lecture seule.
- `client/public/manus-routes.json` : routes publiées `/`, `/chauffeur`, `/admin` et `/404`.
- La migration `supabase/migrations/20261130150000_admin_dashboard_access.sql`, ajoutée dans une itération précédente, a été retirée du dépôt pour cette phase; aucune migration n’est appliquée.

## Conception

Réutiliser l’identité MadaMove : fond gris clair, cartes blanches, accents vert émeraude et mise en page responsive. L’accueil de test demande un pseudo et un rôle, sans e-mail ni mot de passe. Afficher clairement qu’il s’agit d’un mode non sécurisé, temporaire et limité à ce navigateur. Les tableaux chauffeur et admin restent sobres et centrés sur les courses.
