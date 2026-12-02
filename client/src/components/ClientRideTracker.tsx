import { useEffect, useState } from "react";
import { BellRing, Clock3, MapPin, Navigation } from "lucide-react";
import type { DemoProfile, DemoRide } from "@/lib/demoData";
import { approximateDistanceKm, readPassengerDemoRides } from "@/lib/demoData";
import { supabase } from "@/lib/supabase";

export function ClientRideTracker({ profile }: { profile: DemoProfile }) {
  const [rides, setRides] = useState<DemoRide[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const nextRides = await readPassengerDemoRides(profile.id);
        if (active) {
          setRides(nextRides);
          setError("");
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Impossible de charger le suivi de la course.");
      }
    }

    void refresh();
    const channel = supabase
      .channel(`demo-client-rides-${profile.id}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "demo_ride_requests",
        filter: `passenger_id=eq.${profile.id}`,
      }, () => { void refresh(); })
      .subscribe(status => {
        if (active && (status === "CHANNEL_ERROR" || status === "TIMED_OUT")) {
          setError("La connexion temps réel est indisponible. Revenez sur cette page pour actualiser le suivi.");
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [profile.id]);

  const acceptedRides = rides.filter(ride => ride.status === "accepted" || ride.status === "in_progress");
  if (acceptedRides.length === 0 && !error) return null;

  return (
    <section aria-label="Suivi de mes courses" className="mt-5 space-y-3">
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {acceptedRides.map(ride => {
        const distance = approximateDistanceKm(ride);
        return (
          <article key={ride.id} role="status" aria-live="polite" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
            <div className="flex items-start gap-3">
              <BellRing className="mt-0.5 size-5 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <p className="font-semibold">Bonne nouvelle, votre course a été acceptée !</p>
                <p className="mt-1 text-sm">Chauffeur : <strong>{ride.driver_pseudo || "Chauffeur"}</strong></p>
                <p className="mt-1 flex items-center gap-1.5 text-sm"><MapPin className="size-4" /> {ride.pickup_address}</p>
                {ride.driver_eta_minutes != null && <p className="mt-2 flex items-center gap-1.5 text-sm"><Clock3 className="size-4" /> Arrivée estimée dans {ride.driver_eta_minutes} min</p>}
                {distance != null && <p className="mt-2 flex items-center gap-1.5 text-sm"><Navigation className="size-4" /> Chauffeur à environ {distance.toFixed(1)} km (à vol d’oiseau)</p>}
                <p className="mt-2 text-xs text-emerald-800">La position affichée correspond à la dernière position partagée par le chauffeur.</p>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
