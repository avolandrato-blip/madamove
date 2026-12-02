-- Champs de suivi optionnels pour les courses de test uniquement.
ALTER TABLE public.demo_ride_requests
  ADD COLUMN IF NOT EXISTS driver_latitude numeric,
  ADD COLUMN IF NOT EXISTS driver_longitude numeric,
  ADD COLUMN IF NOT EXISTS driver_eta_minutes integer;
