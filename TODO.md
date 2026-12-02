# TODO MadaMove — mode de test pseudo/rôle

- [x] **Profil de test sans authentification :** retirer les écrans et demandes de connexion, d’inscription, d’e-mail et de mot de passe de l’interface active. Demander uniquement un pseudo et un rôle parmi « Client », « Chauffeur » et « Admin »; permettre de changer de profil pour tester les vues.
- [x] **Demandes client en local :** conserver le formulaire de course, la carte, l’estimation d’itinéraire/tarif et le choix voiture/moto. Enregistrer les demandes de test dans le stockage local du navigateur, sans session Supabase ni publication réelle.
- [x] **Étape facultative masquée :** ne pas afficher le champ « Étape intermédiaire » au chargement du formulaire. Afficher un bouton « Ajouter une étape »; au clic, révéler le champ et permettre de le retirer. Un itinéraire sans étape doit rester utilisable.
- [x] **Page chauffeur de test :** rendre `/chauffeur` accessible au profil Chauffeur, afficher les demandes en attente du stockage local, proposer une disponibilité locale, permettre d’accepter une demande et montrer les courses acceptées.
- [x] **Page admin de test :** rendre `/admin` accessible au profil Admin, afficher les indicateurs et les courses en lecture seule à partir du même stockage local; ne pas présenter cette sélection de rôle comme une vraie protection.
- [x] **Avertissement de portée :** préciser que les rôles sont auto-sélectionnés, que les données sont modifiables et restent dans ce navigateur, et qu’aucune course n’est partagée entre appareils.
- [ ] **Sécurité et production — reportées selon la consigne utilisateur :** réintroduire ultérieurement une authentification, des rôles vérifiés côté serveur, des permissions de base de données et un stockage partagé avant toute utilisation réelle. Ne pas appliquer maintenant la migration Supabase admin.
- [x] **Routes publiées :** déclarer `/`, `/chauffeur`, `/admin` et `/404` dans `client/public/manus-routes.json`; fournir un fallback 404 pour les routes directes sous GitHub Pages.

Validation antérieure du code avant le changement de mode : `pnpm check`, `pnpm test` (6 tests) et `pnpm build:static` réussis. Les nouveaux changements doivent être revalidés. Le fichier de migration d’accès admin de l’itération précédente a été retiré du dépôt; aucune migration Supabase n’a été appliquée.
