# Plan — tests MadaMove partagés entre navigateurs

## Approche

Conserver l’application React/Vite, le formulaire de course, la carte, le calcul d’itinéraire et le tarif. L’étape intermédiaire reste cachée au départ; « Ajouter une étape » révèle le champ, qui peut être retiré.

Le profil temporaire reste un pseudo et un rôle (« Client », « Chauffeur », « Admin ») enregistrés dans `localStorage`, sans compte, e-mail ni mot de passe. Les courses de test sont désormais enregistrées dans une table Supabase dédiée `public.demo_ride_requests`, afin d’être visibles depuis plusieurs navigateurs. Les tableaux chauffeur et admin chargent les courses existantes au démarrage, puis s’abonnent à Supabase Realtime (`postgres_changes`) sur `public.demo_ride_requests`; chaque insertion ou modification déclenche une relecture de la liste. Les abonnements sont retirés au démontage des vues, sans polling périodique. Les demandes de ce mode ne sont pas insérées dans `public.ride_requests`, qui reste réservé au flux authentifié existant.

La table de test autorise intentionnellement la lecture, la création et la mise à jour à tous les visiteurs anonymes et authentifiés. Ce mode n’est donc pas sécurisé : les rôles ne sont pas vérifiés et les demandes sont publiques/modifiables. Ne pas y mettre de données personnelles ou de vraies courses. Avant toute utilisation réelle, remettre l’authentification, limiter les politiques RLS et séparer les environnements. La migration de sécurité admin précédente reste retirée et non appliquée.

## Structure

- `client/src/App.tsx` : routes publiques, chauffeur, admin et 404.
- `client/src/pages/Home.tsx` : choix du pseudo/rôle et interface client simplifiée.
- `client/src/lib/demoData.ts` : profil local et accès Supabase à la table de test partagée.
- `client/src/components/RideRequestFormMap.tsx` : formulaire, étape facultative, itinéraire, tarif et insertion de course de test.
- `client/src/components/DriverDashboardDemo.tsx` : interface chauffeur simplifiée, abonnement Realtime aux changements et acceptation écrite dans la table de test.
- `client/src/components/AdminDashboard.tsx` : indicateurs et liste des courses issues de Supabase, actualisées par Realtime.
- `client/public/manus-routes.json` : routes publiées `/`, `/chauffeur`, `/admin` et `/404`.
- `supabase/migrations/20261202090100_demo_ride_requests_public_test_mode.sql` : table de courses de test et permissions publiques temporaires; appliquée au projet MadaMove.
- `supabase/migrations/20261202090200_enable_demo_ride_requests_realtime.sql` : ajout idempotent de la table de test à la publication `supabase_realtime`.

## Conception

Réutiliser l’identité MadaMove — gris clair, blanc, vert émeraude — dans une mise en page mobile simple. Le client arrive directement sur le formulaire « Nouvelle course », sans panneaux marketing ou navigation superflue. Le chauffeur voit une liste compacte de demandes, un bouton de disponibilité et une action d’acceptation. Signaler clairement que le stockage est partagé mais public/non sécurisé.
