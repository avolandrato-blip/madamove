import { useEffect, useRef, useState } from "react";
import { Bike, CarFront, Clock3, MapPin, Navigation, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RideRouteMap } from "@/components/RideRouteMap";
import { DemoRideLifecycleControls } from "@/components/DemoRideLifecycleControls";
import { DemoRideRatingForm } from "@/components/DemoRideRatingForm";
import { DemoDriverVehicleSetup } from "@/components/DemoDriverVehicleSetup";
import {
  approximateDistanceKm,
  readDemoRides,
  updateDemoRide,
  type DemoProfile,
  type DemoRide,
} from "@/lib/demoData";
import { useDemoRideLifecycle } from "@/lib/useDemoRideLifecycle";
import { supabase } from "@/lib/supabase";

type DriverStatus = "ready" | "pause" | "ended";
const driverStatusKey = (driverId: string) => `madamove-driver-status-${driverId}`;
const driverReadySinceKey = (driverId: string) => `madamove-driver-ready-since-${driverId}`;
const pauseAfterMs = 2 * 60 * 60 * 1000;

function navigationUrl(ride: DemoRide) {
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  url.searchParams.set("destination", ride.status === "accepted" ? ride.pickup_address : ride.destination_address);
  url.searchParams.set("travelmode", "driving");
  url.searchParams.set("dir_action", "navigate");
  if (ride.status !== "accepted" && ride.via_address) url.searchParams.set("waypoints", ride.via_address);
  return url.toString();
}

function isAssignedTo(ride: DemoRide, profile: DemoProfile) {
  return ride.selected_driver_id
    ? ride.selected_driver_id === profile.id
    : ride.driver_pseudo === profile.pseudo;
}

export function DriverDashboard({ profile, onChangeProfile }: { profile: DemoProfile; onChangeProfile: () => void }) {
  const [driverStatus, setDriverStatus] = useState<DriverStatus>(() => {
    const saved = window.localStorage.getItem(driverStatusKey(profile.id));
    if (saved === "ready" || saved === "pause" || saved === "ended") return saved;
    return window.localStorage.getItem(`madamove-available-${profile.id}`) === "true" ? "ready" : "pause";
  });
  const [now, setNow] = useState(() => Date.now());
  const [rides, setRides] = useState<DemoRide[]>([]);
  const [etaDrafts, setEtaDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const knownPendingIds = useRef<Set<string> | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "unsupported">(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
    return Notification.permission;
  });

  function openDriverDashboardNotification(ride: DemoRide) {
    if (notificationPermission !== "granted" || !("Notification" in window)) return;
    const notification = new Notification("Nouvelle demande MadaMove", {
      body: `${ride.pickup_address} → ${ride.destination_address}`,
      tag: `madamove-ride-${ride.id}`,
      icon: `${import.meta.env.BASE_URL}favicon.ico`,
      data: { url: `${import.meta.env.BASE_URL}chauffeur` },
    });
    notification.onclick = () => {
      notification.close();
      window.location.assign(`${import.meta.env.BASE_URL}chauffeur`);
    };
  }

  async function enableRideNotifications() {
    if (!("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
  }

  async function refresh() {
    try {
      const nextRides = await readDemoRides();
      const pendingRides = nextRides.filter(ride => ride.status === "pending");
      const nextPendingIds = new Set(pendingRides.map(ride => ride.id));
      const previousPendingIds = knownPendingIds.current;
      knownPendingIds.current = nextPendingIds;
      if (previousPendingIds) {
        pendingRides.filter(ride => !previousPendingIds.has(ride.id)).forEach(openDriverDashboardNotification);
      }
      setRides(nextRides);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de charger les courses.");
    }
  }

  const lifecycleNow = useDemoRideLifecycle(rides, refresh);
  const isOnRide = rides.some(ride => isAssignedTo(ride, profile)
    && (ride.status === "accepted" || ride.status === "in_progress"));
  const readySince = Number(window.localStorage.getItem(driverReadySinceKey(profile.id)) || 0);
  const readyDuration = readySince > 0 ? Math.max(0, now - readySince) : 0;
  const canTakePause = readyDuration >= pauseAfterMs;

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

  useEffect(() => {
    if (driverStatus === "ready" && !window.localStorage.getItem(driverReadySinceKey(profile.id))) {
      window.localStorage.setItem(driverReadySinceKey(profile.id), String(Date.now()));
    }
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [driverStatus, profile.id]);

  function changeDriverStatus(next: DriverStatus) {
    if (isOnRide || next === driverStatus) return;
    if (next === "pause" && !canTakePause) return;
    const timestamp = Date.now();
    setDriverStatus(next);
    window.localStorage.setItem(driverStatusKey(profile.id), next);
    window.localStorage.setItem(`madamove-available-${profile.id}`, String(next === "ready"));
    if (next === "ready") window.localStorage.setItem(driverReadySinceKey(profile.id), String(timestamp));
  }

  async function acceptRide(ride: DemoRide) {
    if (driverStatus !== "ready" || isOnRide || savingId !== null) return;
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
    <div className="min-h-screen bg-[#fbf8ef] text-stone-900">
      <header className="flex items-center justify-between gap-3 border-b border-amber-200/70 bg-stone-950 px-4 py-3 text-amber-50 sm:px-8">
        <Link href="/" className="font-bold tracking-tight text-amber-200">MadaMove <span className="font-normal text-amber-100/60">royal</span></Link>
        <div className="flex items-center gap-3 text-sm"><span>{profile.pseudo} · Chauffeur</span><Button size="sm" variant="outline" onClick={onChangeProfile}>Changer</Button></div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="royal-eyebrow">Espace chauffeur</p><h1 className="mt-1 text-2xl font-bold">Courses</h1><p className="mt-1 text-sm text-stone-500">Demandes de test partagées entre navigateurs</p></div>
          <div className="flex flex-wrap items-center gap-2"><Button size="sm" variant="outline" onClick={() => void refresh()}><RefreshCw className="mr-2 size-4" />Actualiser</Button>{notificationPermission === "granted" ? <span className="rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-900">Notifications activées</span> : notificationPermission !== "unsupported" && <Button size="sm" variant="outline" onClick={() => void enableRideNotifications()}>Activer les notifications</Button>}<span className={`rounded-full px-3 py-1.5 text-xs font-bold ${driverStatus === "ready" ? "bg-blue-100 text-blue-900" : driverStatus === "pause" ? "bg-amber-100 text-amber-900" : "bg-red-100 text-red-900"}`}>{isOnRide ? "En course" : driverStatus === "ready" ? "Prêt" : driverStatus === "pause" ? "Pause" : "Terminer journée"}</span></div>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <section className="royal-card mt-6 rounded-3xl p-4 shadow-[0_18px_50px_-30px_rgba(30,64,175,0.35)] sm:p-5" aria-labelledby="driver-status-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="royal-eyebrow">Disponibilité</p><h2 id="driver-status-title" className="mt-1 font-bold text-stone-900">Choisissez votre statut</h2><p className="mt-1 text-xs text-stone-600">Seul le statut <strong>Prêt</strong> autorise l’acceptation d’une course.</p></div>
            <select aria-label="Statut du chauffeur" value={driverStatus} disabled={isOnRide} onChange={event => changeDriverStatus(event.target.value as DriverStatus)} className="h-10 rounded-xl border border-blue-200 bg-white px-3 text-sm font-semibold text-blue-950 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100">
              <option value="ready">Prêt</option>
              <option value="pause" disabled={!canTakePause}>Pause{!canTakePause ? " · après 2 h" : ""}</option>
              <option value="ended">Terminer journée</option>
            </select>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <button type="button" disabled={isOnRide} onClick={() => changeDriverStatus("ready")} className={`rounded-2xl border p-3 text-left ${driverStatus === "ready" ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600" : "border-stone-200 bg-white hover:border-blue-300"}`}><span className="block text-sm font-bold text-blue-950">Prêt</span><span className="mt-1 block text-xs text-stone-500">Recevoir et accepter des courses</span></button>
            <button type="button" disabled={isOnRide || !canTakePause} onClick={() => changeDriverStatus("pause")} className={`rounded-2xl border p-3 text-left ${driverStatus === "pause" ? "border-amber-500 bg-amber-50 ring-1 ring-amber-500" : "border-stone-200 bg-white hover:border-amber-300 disabled:cursor-not-allowed disabled:opacity-50"}`}><span className="block text-sm font-bold text-amber-900">Pause</span><span className="mt-1 block text-xs text-stone-500">Disponible après 2 h en statut Prêt</span></button>
            <button type="button" disabled={isOnRide} onClick={() => changeDriverStatus("ended")} className={`rounded-2xl border p-3 text-left ${driverStatus === "ended" ? "border-red-500 bg-red-50 ring-1 ring-red-500" : "border-stone-200 bg-white hover:border-red-300"}`}><span className="block text-sm font-bold text-red-900">Terminer journée</span><span className="mt-1 block text-xs text-stone-500">Ne plus recevoir de demandes</span></button>
          </div>
          {driverStatus === "ready" && <p className="mt-3 text-xs font-medium text-blue-900">{canTakePause ? "Votre pause est maintenant disponible." : `Pause disponible dans ${Math.ceil((pauseAfterMs - readyDuration) / 60000)} min.`}</p>}
        </section>

        <div className="mt-6">
          <DemoDriverVehicleSetup driverId={profile.id} />
        </div>

        <section className="mt-7">
          <div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold">En attente</h2><p className="mt-1 text-xs text-stone-500">Les demandes sans catégorie restent visibles pour tous les chauffeurs.</p></div><span className="text-sm text-stone-500">{pending.length}</span></div>
          {pending.length === 0 ? <p className="rounded-xl border border-dashed bg-white p-6 text-center text-sm text-slate-500">Aucune demande pour le moment.</p> : (
            <div className="space-y-3">{pending.map(ride => (
              <article key={ride.id} className="rounded-2xl border bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold">{ride.service_type === "moto" ? <Bike className="size-4 text-amber-700" /> : <CarFront className="size-4 text-amber-700" />}{ride.service_type === "moto" ? "Moto" : "Voiture"} · {ride.passenger_pseudo}</div>
                    <p className="mt-2 text-sm">{ride.pickup_address} <span className="text-slate-400">→</span> {ride.destination_address}</p>
                    {ride.via_address && <p className="mt-1 text-xs text-slate-500">Étape : {ride.via_address}</p>}
                  </div>
                  <div className="text-right"><strong className="text-amber-800">{money(ride.proposed_price)}</strong><p className="mt-1 text-xs text-stone-500">{ride.passenger_count} passager(s) · {ride.luggage_count} bagage(s)</p></div>
                </div>
                <div className="mt-4 overflow-hidden rounded-xl border border-blue-100" aria-label="Carte du trajet demandé"><RideRouteMap ride={ride} className="h-[230px]" /></div>
                <Button size="sm" disabled={driverStatus !== "ready" || isOnRide || savingId !== null} onClick={() => void acceptRide(ride)} className="mt-3 bg-blue-800 text-white hover:bg-blue-900">{isOnRide ? "En course — demande indisponible" : savingId === ride.id ? "Enregistrement…" : driverStatus !== "ready" ? "Passez en statut Prêt pour accepter" : "Accepter"}</Button>
              </article>
            ))}</div>
          )}
        </section>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Mes courses en cours</h2><span className="text-sm text-slate-500">{assigned.length}</span></div>
          {assigned.length === 0 ? <p className="rounded-xl border bg-white p-4 text-sm text-slate-500">Aucune course acceptée.</p> : <div className="space-y-4">{assigned.map(ride => {
            const distance = approximateDistanceKm(ride);
            return <article key={ride.id} className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap justify-between gap-2 text-sm"><span className="font-semibold">{ride.pickup_address} → {ride.destination_address}<span className="ml-2 font-normal text-slate-500">· {ride.passenger_pseudo}</span></span><strong className="text-emerald-800">{money(ride.final_price ?? ride.proposed_price)}</strong></div>
              {ride.via_address && <p className="mt-1 text-xs text-slate-500">Étape : {ride.via_address}</p>}
              {ride.status === "accepted" && <div className="mt-4 overflow-hidden rounded-xl border border-blue-100" aria-label="Carte du chauffeur vers le point de départ"><RideRouteMap ride={ride} mode="to-pickup" className="h-[270px]" /></div>}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {ride.status === "accepted" && <Button size="sm" variant="outline" disabled={savingId === ride.id} onClick={() => shareCurrentPosition(ride)}><MapPin className="mr-2 size-4" />{savingId === ride.id ? "Enregistrement…" : ride.driver_latitude != null && ride.driver_longitude != null ? "Actualiser ma position partagée" : "Partager ma position"}</Button>}
                {distance != null && <span className="flex items-center gap-1.5 text-sm text-slate-600"><Navigation className="size-4 text-emerald-700" />Environ {distance.toFixed(1)} km du client (à vol d’oiseau)</span>}
              </div>
              {ride.status === "accepted" && <div className="mt-4 rounded-xl bg-slate-50 p-3"><label htmlFor={`eta-${ride.id}`} className="mb-2 flex items-center gap-2 text-sm font-medium"><Clock3 className="size-4 text-emerald-700" />Délai d’arrivée estimé</label><div className="flex flex-wrap gap-2"><Input id={`eta-${ride.id}`} type="number" min={1} max={240} step={1} inputMode="numeric" placeholder="Minutes" value={etaDrafts[ride.id] ?? ride.driver_eta_minutes?.toString() ?? ""} onChange={event => setEtaDrafts(current => ({ ...current, [ride.id]: event.target.value }))} className="w-32 bg-white" /><Button size="sm" disabled={savingId === ride.id} onClick={() => void saveArrivalEstimate(ride)} className="bg-emerald-700 text-white hover:bg-emerald-800">Indiquer l’arrivée</Button>{ride.driver_eta_minutes != null && <span className="self-center text-sm text-slate-600">Le client voit : {ride.driver_eta_minutes} min</span>}</div></div>}
              <DemoRideLifecycleControls ride={ride} actor="driver" now={lifecycleNow} onChanged={refresh} />
              {ride.status === "accepted" && <a href={navigationUrl(ride)} target="_blank" rel="noreferrer" className="mt-3 inline-flex h-10 items-center gap-2 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"><Navigation className="size-4" />Naviguer vers le client</a>}
              {ride.status === "in_progress" && <><div className="mt-4 overflow-hidden rounded-xl border border-amber-100" aria-label="Carte du trajet vers la destination"><RideRouteMap ride={ride} mode="to-destination" className="h-[270px]" /></div><a href={navigationUrl(ride)} target="_blank" rel="noreferrer" className="mt-3 inline-flex h-10 items-center gap-2 rounded-md bg-amber-700 px-4 text-sm font-medium text-white hover:bg-amber-800"><Navigation className="size-4" />Naviguer vers la destination</a></>}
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
