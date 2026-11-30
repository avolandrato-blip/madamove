# Plan — évolution des espaces MadaMove

## Approche

Conserver le site React/Vite, Supabase Auth/Postgres et Leaflet/OSRM ainsi que les fonctionnalités déjà livrées de profil, d’itinéraire et de contact sécurisé. Dans le formulaire de course, l’arrêt intermédiaire est masqué par défaut; un bouton l’ajoute à la demande et permet ensuite de le retirer. Une course sans arrêt reste le cas principal.

Le numéro reste visible uniquement à son propriétaire dans son formulaire de profil. Pour les courses acceptées ou en cours, le passager et le conducteur affecté disposent d’un bouton d’appel qui récupère à la demande le téléphone de l’autre participant par une fonction RPC sécurisée; RLS demeure la barrière pour les lignes de course.

Rendre l’espace chauffeur existant accessible via `/chauffeur`, sans dupliquer son implémentation. Ajouter une page `/admin` réservée aux comptes dont le rôle est `admin`, avec indicateurs opérationnels et liste de courses récente en lecture seule; ne pas afficher de numéros de téléphone ni offrir d’actions d’administration non demandées. Le rôle admin n’est jamais une option à l’inscription. Ajouter une migration avec vérification RLS et protection contre l’auto-promotion; elle et la promotion initiale d’un compte administrateur doivent être appliquées explicitement dans Supabase.

## Structure

- `client/src/App.tsx` : routes publiques, chauffeur et administration.
- `client/src/pages/Home.tsx` : session, contrôle de rôles et rendu des espaces.
- `client/src/components/RideRequestFormMap.tsx` : bouton et champ d’étape conditionnel, itinéraires et tarif.
- `client/src/components/DriverDashboard.tsx` : espace chauffeur existant réutilisé sur sa route dédiée.
- `client/src/components/AdminDashboard.tsx` : tableau d’administration en lecture seule.
- `client/public/manus-routes.json` : manifeste complet des pages publiées.
- `supabase/migrations/20261130150000_admin_dashboard_access.sql` : vérification du rôle admin, prévention de l’auto-promotion et politiques de lecture.

## Conception

Réutiliser l’identité MadaMove : fond gris clair, cartes blanches, accents vert émeraude et mise en page responsive. Le bouton « Ajouter une étape » est visible près des adresses; le champ n’apparaît qu’après activation. Les espaces chauffeur et admin utilisent des tableaux de bord sobres, axés sur les courses. Le panneau admin minimise les données personnelles et reste strictement en lecture seule.
