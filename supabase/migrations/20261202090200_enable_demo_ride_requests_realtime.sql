-- Publier les changements des courses de test via Supabase Realtime.
-- La vérification rend cette migration rejouable sans affecter les autres tables.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'demo_ride_requests'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.demo_ride_requests;
  END IF;
END
$$;
