import { useEffect, useState } from "react";
import { BellRing, Clock3, MapPin, Navigation } from "lucide-react";
import type { DemoProfile, DemoRide } from "@/lib/demoData";
import { approximateDistanceKm, areValidCoordinates, readPassengerDemoRides, updateDemoRide } from "@/lib/demoData";
import { DemoRideLifecycleControls } from "@/components/DemoRideLifecycleControls";
import { DemoRideRatingForm } from "@/components/DemoRideRatingForm";
import { RideRouteMap } from "@/components/RideRouteMap";
import { useDemoRideLifecycle } from "@/lib/useDemoRideLifecycle";
import { supabase } from "@/lib/supabase";

export function ClientRideTracker({ profile }: { profile: DemoProfile }) {
  const [rides, setRides] = useState<DemoRide[]>([]);
  const [error, setError] = useState("");
  const [positionSaving, setPositionSaving] = useState<string | null>(null);

  async function refresh() {
    try {
      setRides(await readPassengerDemoRides(profile.id));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de charger le suivi de la course.");
    }
  }

  const now = useDemoRideLifecycle(rides, refresh);

  useEffect(() => {
    let active = true;
    async function load() {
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

    void load();
    const channel = supabase
      .channel(`demo-client-rides-${profile.id}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "demo_ride_requests",
        filter: `passenger_id=eq.${profile.id}`,
      }, () => { void load(); })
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

  const activeRides = rides.filter(ride => ride.status === "accepted" || ride.status === "in_progress");
  const history = rides.filter(ride => ride.status === "completed");
  if (activeRides.length === 0 && history.length === 0 && !error) return null;

  async function sharePassengerPosition(ride: DemoRide) {
    if (!navigator.geolocation) {
      setError("La géolocalisation n’est pas disponible sur ce navigateur.");
      return;
    }
    setPositionSaving(ride.id);
    setError("");
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        await updateDemoRide(ride.id, {
          passenger_latitude: position.coords.latitude,
          passenger_longitude: position.coords.longitude,
        });
        await refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Impossible de partager votre position.");
      } finally {
        setPositionSaving(null);
      }
    }, cause => {
      setError(cause.code === cause.PERMISSION_DENIED ? "Autorisez la localisation pour partager votre position avec le chauffeur." : "Impossible de récupérer votre position actuelle.");
      setPositionSaving(null);
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  }

  return (
    <section aria-label="Suivi de mes courses" className="mt-5 space-y-4">
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {activeRides.map(ride => {
        const distance = approximateDistanceKm(ride);
        const passengerPosition = areValidCoordinates(ride.passenger_latitude, ride.passenger_longitude)
          ? [Number(ride.passenger_latitude), Number(ride.passenger_longitude)] as [number, number]
          : null;
        return (
          <article key={ride.id} role="status" aria-live="polite" className="rounded-2xl border border-emerald-200 bg-white p-4 text-emerald-950 shadow-sm">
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
            <div className="mt-4 overflow-hidden rounded-xl border border-blue-100" aria-label="Carte du chauffeur et de votre position"><RideRouteMap ride={ride} mode={ride.status === "accepted" ? "to-pickup" : "to-destination"} passengerPosition={passengerPosition} className="h-[270px]" /></div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => void sharePassengerPosition(ride)} disabled={positionSaving === ride.id} className="inline-flex h-10 items-center gap-2 rounded-md border border-violet-200 bg-white px-4 text-sm font-medium text-violet-800 hover:bg-violet-50 disabled:opacity-60"><MapPin className="size-4" />{positionSaving === ride.id ? "Partage…" : passengerPosition ? "Actualiser ma position" : "Partager ma position"}</button>
              <span className="text-xs text-slate-500">Le zoom inclut le chauffeur et votre position GPS.</span>
            </div>
            <DemoRideLifecycleControls ride={ride} actor="passenger" now={now} onChanged={refresh} />
          </article>
        );
      })}
      {history.length > 0 && <div className="space-y-3">
        <h2 className="font-semibold text-slate-900">Mes courses terminées</h2>
        {history.map(ride => <article key={ride.id} className="rounded-2xl border bg-white p-4">
          <p className="text-sm font-semibold text-slate-900">{ride.pickup_address} → {ride.destination_address}</p>
          <p className="mt-1 text-xs text-slate-500">Chauffeur : {ride.driver_pseudo || "—"}{ride.completed_at ? ` · Terminée ${new Date(ride.completed_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}` : ""}</p>
          <DemoRideRatingForm ride={ride} actor="passenger" onSaved={refresh} />
        </article>)}
      </div>}
    </section>
  );
}
