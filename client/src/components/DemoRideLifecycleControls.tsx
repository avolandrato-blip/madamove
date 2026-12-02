import { useState } from "react";
import { CheckCircle2, Clock3, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { automaticStartDelaySeconds, arrivalProximityMeters, getArrivalMatchAt, updateDemoRide, type DemoRide } from "@/lib/demoData";

export type RideActor = "driver" | "passenger";

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("La géolocalisation n’est pas disponible sur ce navigateur."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, error => {
      reject(new Error(error.code === error.PERMISSION_DENIED
        ? "Autorisez la géolocalisation pour confirmer votre présence."
        : "Impossible de récupérer votre position actuelle."));
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 });
  });
}

export function DemoRideLifecycleControls({ ride, actor, now, onChanged }: {
  ride: DemoRide;
  actor: RideActor;
  now: number;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mineArrivedAt = actor === "driver" ? ride.driver_arrived_at : ride.passenger_arrived_at;
  const otherArrivedAt = actor === "driver" ? ride.passenger_arrived_at : ride.driver_arrived_at;
  const matchAt = getArrivalMatchAt(ride);
  const secondsLeft = matchAt == null
    ? null
    : Math.max(0, Math.ceil((matchAt + automaticStartDelaySeconds * 1000 - now) / 1000));

  async function markPresent() {
    setBusy(true);
    setError("");
    try {
      const position = await getPosition();
      const timestamp = new Date().toISOString();
      const presence = actor === "driver"
        ? { driver_arrived_at: timestamp, driver_latitude: position.coords.latitude, driver_longitude: position.coords.longitude }
        : { passenger_arrived_at: timestamp, passenger_latitude: position.coords.latitude, passenger_longitude: position.coords.longitude };
      await updateDemoRide(ride.id, presence, "accepted");
      await onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’enregistrer votre présence.");
    } finally {
      setBusy(false);
    }
  }

  async function startManually() {
    setBusy(true);
    setError("");
    try {
      await updateDemoRide(ride.id, { status: "in_progress", started_at: new Date().toISOString() }, "accepted");
      await onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de démarrer la course.");
    } finally {
      setBusy(false);
    }
  }

  async function finishRide() {
    setBusy(true);
    setError("");
    try {
      await updateDemoRide(ride.id, { status: "completed", completed_at: new Date().toISOString() }, "in_progress");
      await onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de terminer la course.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
      {ride.status === "accepted" && <>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void markPresent()}>
            <LocateFixed className="mr-2 size-4" />{busy ? "Enregistrement…" : actor === "driver" ? mineArrivedAt ? "Actualiser ma présence" : "Je suis là" : mineArrivedAt ? "Actualiser ma présence" : "J’arrive"}
          </Button>
          <Button size="sm" disabled={busy} onClick={() => void startManually()} className="bg-emerald-700 text-white hover:bg-emerald-800">Commencer manuellement</Button>
        </div>
        <p className="mt-2 text-xs text-slate-600">
          {matchAt != null && secondsLeft != null
            ? secondsLeft > 0
              ? `GPS à moins de ${arrivalProximityMeters} m : démarrage automatique dans ${secondsLeft} s.`
              : "Démarrage automatique en cours…"
            : mineArrivedAt && otherArrivedAt
              ? `Les positions GPS ne concordent pas encore (rayon ${arrivalProximityMeters} m). Actualisez votre présence ou démarrez manuellement.`
              : mineArrivedAt
                ? "Présence enregistrée; en attente de l’autre participant."
                : `Confirmez votre présence GPS. Si les deux positions sont à moins de ${arrivalProximityMeters} m, la course commencera après ${automaticStartDelaySeconds} secondes.`}
        </p>
      </>}
      {ride.status === "in_progress" && <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium text-emerald-800"><CheckCircle2 className="size-4" />Course en cours</p>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void finishRide()}>{busy ? "Enregistrement…" : "Terminer la course"}</Button>
      </div>}
      {ride.started_at && <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><Clock3 className="size-3.5" />{ride.completed_at ? "Terminée le " : "Démarrée le "}{new Date(ride.completed_at || ride.started_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
