import { useEffect, useState } from "react";
import { Bike, CarFront, Clock3, MapPin, Navigation, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapView, type MapPosition } from "@/components/Map";
import { DemoRideLifecycleControls } from "@/components/DemoRideLifecycleControls";
import { DemoRideRatingForm } from "@/components/DemoRideRatingForm";
import {
  areValidCoordinates,
  approximateDistanceKm,
  readDemoRides,
  updateDemoRide,
  type DemoProfile,
  type DemoRide,
} from "@/lib/demoData";
import { useDemoRideLifecycle } from "@/lib/useDemoRideLifecycle";
import { supabase } from "@/lib/supabase";

function navigationUrl(ride: DemoRide) {
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  url.searchParams.set("destination", ride.destination_address);
  url.searchParams.set("travelmode", "driving");
  url.searchParams.set("dir_action", "navigate");
  if (ride.via_address) url.searchParams.set("waypoints", ride.via_address);
  return url.toString();
}

function isAssignedTo(ride: DemoRide, profile: DemoProfile) {
  return ride.selected_driver_id
    ? ride.selected_driver_id === profile.id
    : ride.driver_pseudo === profile.pseudo;
}

export function DriverDashboard({ profile, onChangeProfile }: { profile: DemoProfile; onChangeProfile: () => void }) {
  const [available, setAvailable] = useState(() => window.localStorage.getItem(`madamove-available-${profile.id}`) === "true");
  const [rides, setRides] = useState<DemoRide[]>([]);
  const [etaDrafts, setEtaDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  async function refresh() {
    try {
      setRides(await readDemoRides());
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de charger les courses.");
    }
  }

  const now = useDemoRideLifecycle(rides, refresh);
  const isOnRide = rides.some(ride => isAssignedTo(ride, profile)
    && (ride.status === "accepted" || ride.status === "in_progress"));

  useEffect(() => {
    void refresh();
    const channel = supabase
      .channel("demo-rides-driver")
      .on("postgres_changes", { event: "*", schema: "public", table: "demo_ride_requests" }, () => {
        void refresh();
      })
      .subscribe(status => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setError("La connexion temps réel est momentanément indisponible.");
        }
      });
    return () => { void supabase.removeChannel(channel); };
  }, []);

  function toggleAvailability() {
    if (isOnRide) return;
    const next = !available;
    setAvailable(next);
    window.localStorage.setItem(`madamove-available-${profile.id}`, String(next));
  }

  async function acceptRide(ride: DemoRide) {
    if (!available || isOnRide || savingId !== null) return;
    setSavingId(ride.id);
    setError("");
    try {
      await updateDemoRide(ride.id, {
        status: "accepted",
        selected_driver_id: profile.id,
        driver_pseudo: profile.pseudo,
        final_price: ride.proposed_price,
      }, "pending");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’accepter cette course.");
    } finally {
      setSavingId(null);
    }
  }

  async function shareCurrentPosition(ride: DemoRide) {
    if (!navigator.geolocation) {
      setError("La géolocalisation n’est pas disponible sur ce navigateur.");
      return;
    }
    setSavingId(ride.id);
    setError("");
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        await updateDemoRide(ride.id, {
          driver_latitude: position.coords.latitude,
          driver_longitude: position.coords.longitude,
        });
        await refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Impossible d’enregistrer votre position.");
      } finally {
        setSavingId(null);
      }
    }, cause => {
      setError(cause.code === cause.PERMISSION_DENIED
        ? "Autorisez la géolocalisation pour partager votre position avec ce client."
        : "Impossible de récupérer votre position actuelle.");
      setSavingId(null);
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  }

  async function saveArrivalEstimate(ride: DemoRide) {
    const minutes = Number(etaDrafts[ride.id] ?? ride.driver_eta_minutes ?? "");
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240) {
      setError("Indiquez un délai d’arrivée entre 1 et 240 minutes.");
      return;
    }
    setSavingId(ride.id);
    setError("");
    try {
      await updateDemoRide(ride.id, { driver_eta_minutes: minutes });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’enregistrer le délai d’arrivée.");
    } finally {
      setSavingId(null);
    }
  }

  const pending = rides.filter(ride => ride.status === "pending");
  const assigned = rides.filter(ride => isAssignedTo(ride, profile) && (ride.status === "accepted" || ride.status === "in_progress"));
  const history = rides.filter(ride => isAssignedTo(ride, profile) && ride.status === "completed");
  const money = (amount: number) => `${Number(amount).toLocaleString("fr-FR")} Ar`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between gap-3 border-b bg-white px-4 py-3 sm:px-8">
        <Link href="/" className="font-bold text-emerald-800">MadaMove</Link>
        <div className="flex items-center gap-3 text-sm"><span>{profile.pseudo} · Chauffeur</span><Button size="sm" variant="outline" onClick={onChangeProfile}>Changer</Button></div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h1 className="text-2xl font-bold">Courses</h1><p className="mt-1 text-sm text-slate-500">Demandes de test partagées entre navigateurs</p></div>
          <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => void refresh()}><RefreshCw className="mr-2 size-4" />Actualiser</Button><Button size="sm" disabled={isOnRide} onClick={toggleAvailability} className={isOnRide ? "bg-amber-700 text-white" : available ? "bg-emerald-700 text-white" : "bg-slate-700 text-white"}>{isOnRide ? "En course" : available ? "Disponible" : "Indisponible"}</Button></div>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <section className="mt-7">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">En attente</h2><span className="text-sm text-slate-500">{pending.length}</span></div>
          {pending.length === 0 ? <p className="rounded-xl border border-dashed bg-white p-6 text-center text-sm text-slate-500">Aucune demande pour le moment.</p> : (
            <div className="space-y-3">{pending.map(ride => (
              <article key={ride.id} className="rounded-2xl border bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold">{ride.service_type === "moto" ? <Bike className="size-4 text-emerald-700" /> : <CarFront className="size-4 text-emerald-700" />}{ride.service_type === "moto" ? "Moto" : "Voiture"} · {ride.passenger_pseudo}</div>
                    <p className="mt-2 text-sm">{ride.pickup_address} <span className="text-slate-400">→</span> {ride.destination_address}</p>
                    {ride.via_address && <p className="mt-1 text-xs text-slate-500">Étape : {ride.via_address}</p>}
                  </div>
                  <div className="text-right"><strong className="text-emerald-800">{money(ride.proposed_price)}</strong><p className="mt-1 text-xs text-slate-500">{ride.passenger_count} passager(s) · {ride.luggage_count} bagage(s)</p></div>
                </div>
                <Button size="sm" disabled={!available || isOnRide || savingId !== null} onClick={() => void acceptRide(ride)} className="mt-3 bg-emerald-700 text-white hover:bg-emerald-800">{isOnRide ? "En course — demande indisponible" : savingId === ride.id ? "Enregistrement…" : !available ? "Passez en disponible pour accepter" : "Accepter"}</Button>
              </article>
            ))}</div>
          )}
        </section>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Mes courses en cours</h2><span className="text-sm text-slate-500">{assigned.length}</span></div>
          {assigned.length === 0 ? <p className="rounded-xl border bg-white p-4 text-sm text-slate-500">Aucune course acceptée.</p> : <div className="space-y-4">{assigned.map(ride => {
            const pickup = areValidCoordinates(ride.pickup_latitude, ride.pickup_longitude)
              ? [Number(ride.pickup_latitude), Number(ride.pickup_longitude)] as MapPosition
              : null;
            const driver = areValidCoordinates(ride.driver_latitude, ride.driver_longitude)
              ? [Number(ride.driver_latitude), Number(ride.driver_longitude)] as MapPosition
              : null;
            const distance = approximateDistanceKm(ride);
            return <article key={ride.id} className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap justify-between gap-2 text-sm"><span className="font-semibold">{ride.pickup_address} → {ride.destination_address}<span className="ml-2 font-normal text-slate-500">· {ride.passenger_pseudo}</span></span><strong className="text-emerald-800">{money(ride.final_price ?? ride.proposed_price)}</strong></div>
              {ride.via_address && <p className="mt-1 text-xs text-slate-500">Étape : {ride.via_address}</p>}
              {ride.status === "accepted" && <div className="mt-4 overflow-hidden rounded-xl border" aria-label="Carte du point de départ du client, visible après acceptation"><MapView className="h-[240px]" initialCenter={pickup ?? undefined} initialZoom={13} pickupPosition={pickup} driverPosition={driver} /></div>}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {ride.status === "accepted" && <Button size="sm" variant="outline" disabled={savingId === ride.id} onClick={() => shareCurrentPosition(ride)}><MapPin className="mr-2 size-4" />{savingId === ride.id ? "Enregistrement…" : driver ? "Actualiser ma position partagée" : "Partager ma position"}</Button>}
                {distance != null && <span className="flex items-center gap-1.5 text-sm text-slate-600"><Navigation className="size-4 text-emerald-700" />Environ {distance.toFixed(1)} km du client (à vol d’oiseau)</span>}
              </div>
              {ride.status === "accepted" && <div className="mt-4 rounded-xl bg-slate-50 p-3"><label htmlFor={`eta-${ride.id}`} className="mb-2 flex items-center gap-2 text-sm font-medium"><Clock3 className="size-4 text-emerald-700" />Délai d’arrivée estimé</label><div className="flex flex-wrap gap-2"><Input id={`eta-${ride.id}`} type="number" min={1} max={240} step={1} inputMode="numeric" placeholder="Minutes" value={etaDrafts[ride.id] ?? ride.driver_eta_minutes?.toString() ?? ""} onChange={event => setEtaDrafts(current => ({ ...current, [ride.id]: event.target.value }))} className="w-32 bg-white" /><Button size="sm" disabled={savingId === ride.id} onClick={() => void saveArrivalEstimate(ride)} className="bg-emerald-700 text-white hover:bg-emerald-800">Indiquer l’arrivée</Button>{ride.driver_eta_minutes != null && <span className="self-center text-sm text-slate-600">Le client voit : {ride.driver_eta_minutes} min</span>}</div></div>}
              <DemoRideLifecycleControls ride={ride} actor="driver" now={now} onChanged={refresh} />
              {ride.status === "in_progress" && <a href={navigationUrl(ride)} target="_blank" rel="noreferrer" className="mt-3 inline-flex h-10 items-center gap-2 rounded-md bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800"><Navigation className="size-4" />Ouvrir la navigation</a>}
            </article>;
          })}</div>}
        </section>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Historique de mes courses</h2><span className="text-sm text-slate-500">{history.length}</span></div>
          {history.length === 0 ? <p className="rounded-xl border bg-white p-4 text-sm text-slate-500">Aucune course terminée.</p> : <div className="space-y-3">{history.map(ride => <article key={ride.id} className="rounded-2xl border bg-white p-4"><p className="text-sm font-semibold">{ride.passenger_pseudo} · {ride.pickup_address} → {ride.destination_address}</p><p className="mt-1 text-xs text-slate-500">Terminée {ride.completed_at ? new Date(ride.completed_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : ""}</p><DemoRideRatingForm ride={ride} actor="driver" onSaved={refresh} /></article>)}</div>}
        </section>
        <p className="mt-6 text-xs text-slate-500">Mise à jour en temps réel. Le rôle et les données de test ne sont pas protégés.</p>
      </main>
    </div>
  );
}
