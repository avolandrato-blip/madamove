import { useEffect, useState } from "react";
import { Bike, CarFront, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { readDemoRides, updateDemoRide, type DemoProfile, type DemoRide } from "@/lib/demoData";
import { supabase } from "@/lib/supabase";

export function DriverDashboard({ profile, onChangeProfile }: { profile: DemoProfile; onChangeProfile: () => void }) {
  const [available, setAvailable] = useState(() => window.localStorage.getItem(`madamove-available-${profile.id}`) === "true");
  const [rides, setRides] = useState<DemoRide[]>([]);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  async function refresh() {
    try { setRides(await readDemoRides()); setError(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Impossible de charger les courses."); }
  }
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
    const next = !available;
    setAvailable(next);
    window.localStorage.setItem(`madamove-available-${profile.id}`, String(next));
  }
  async function acceptRide(ride: DemoRide) {
    setSavingId(ride.id);
    setError("");
    try {
      await updateDemoRide(ride.id, { status: "accepted", selected_driver_id: profile.id, driver_pseudo: profile.pseudo, final_price: ride.proposed_price });
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Impossible d’accepter cette course."); }
    finally { setSavingId(null); }
  }
  const pending = rides.filter(ride => ride.status === "pending");
  const assigned = rides.filter(ride => ride.selected_driver_id === profile.id || ride.driver_pseudo === profile.pseudo);
  const money = (amount: number) => `${Number(amount).toLocaleString("fr-FR")} Ar`;
  return <div className="min-h-screen bg-slate-50 text-slate-900"><header className="flex items-center justify-between gap-3 border-b bg-white px-4 py-3 sm:px-8"><Link href="/" className="font-bold text-emerald-800">MadaMove</Link><div className="flex items-center gap-3 text-sm"><span>{profile.pseudo} · Chauffeur</span><Button size="sm" variant="outline" onClick={onChangeProfile}>Changer</Button></div></header>
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Courses</h1><p className="mt-1 text-sm text-slate-500">Demandes de test partagées entre navigateurs</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => void refresh()}><RefreshCw className="mr-2 size-4" />Actualiser</Button><Button size="sm" onClick={toggleAvailability} className={available ? "bg-emerald-700 text-white" : "bg-slate-700 text-white"}>{available ? "Disponible" : "Indisponible"}</Button></div></div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <section className="mt-7"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">En attente</h2><span className="text-sm text-slate-500">{pending.length}</span></div>{pending.length === 0 ? <p className="rounded-xl border border-dashed bg-white p-6 text-center text-sm text-slate-500">Aucune demande pour le moment.</p> : <div className="space-y-3">{pending.map(ride => <article key={ride.id} className="rounded-2xl border bg-white p-4 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2 text-sm font-semibold">{ride.service_type === "moto" ? <Bike className="size-4 text-emerald-700" /> : <CarFront className="size-4 text-emerald-700" />}{ride.service_type === "moto" ? "Moto" : "Voiture"} · {ride.passenger_pseudo}</div><p className="mt-2 text-sm">{ride.pickup_address} <span className="text-slate-400">→</span> {ride.destination_address}</p>{ride.via_address && <p className="mt-1 text-xs text-slate-500">Étape : {ride.via_address}</p>}</div><div className="text-right"><strong className="text-emerald-800">{money(ride.proposed_price)}</strong><p className="mt-1 text-xs text-slate-500">{ride.passenger_count} passager(s) · {ride.luggage_count} bagage(s)</p></div></div><Button size="sm" disabled={!available || savingId === ride.id} onClick={() => void acceptRide(ride)} className="mt-3 bg-emerald-700 text-white hover:bg-emerald-800">{!available ? "Passez en disponible pour accepter" : savingId === ride.id ? "Enregistrement…" : "Accepter"}</Button></article>)}</div>}</section>
      <section className="mt-8"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Mes courses acceptées</h2><span className="text-sm text-slate-500">{assigned.length}</span></div>{assigned.length === 0 ? <p className="rounded-xl border bg-white p-4 text-sm text-slate-500">Aucune course acceptée.</p> : <div className="space-y-2">{assigned.map(ride => <article key={ride.id} className="flex flex-wrap justify-between gap-2 rounded-xl border bg-white p-4 text-sm"><span>{ride.pickup_address} → {ride.destination_address}<span className="ml-2 text-slate-500">· {ride.passenger_pseudo}</span></span><strong className="text-emerald-800">{money(ride.final_price ?? ride.proposed_price)}</strong></article>)}</div>}</section>
      <p className="mt-6 text-xs text-slate-500">Mise à jour en temps réel. Le rôle et les données de test ne sont pas protégés.</p>
    </main></div>;
}
