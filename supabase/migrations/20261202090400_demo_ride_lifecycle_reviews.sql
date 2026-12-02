-- Cycle de présence, démarrage, fin et évaluations de la table de test uniquement.
ALTER TABLE public.demo_ride_requests
  ADD COLUMN IF NOT EXISTS driver_arrived_at timestamptz,
  ADD COLUMN IF NOT EXISTS passenger_arrived_at timestamptz,
  ADD COLUMN IF NOT EXISTS passenger_latitude numeric,
  ADD COLUMN IF NOT EXISTS passenger_longitude numeric,
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS driver_rating_stars smallint,
  ADD COLUMN IF NOT EXISTS driver_rating_tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS driver_rating_comment text,
  ADD COLUMN IF NOT EXISTS passenger_rating_stars smallint,
  ADD COLUMN IF NOT EXISTS passenger_rating_tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS passenger_rating_comment text;
