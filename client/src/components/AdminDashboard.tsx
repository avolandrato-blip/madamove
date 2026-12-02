import { useEffect, useState } from "react";
import { ArrowLeft, Bike, CarFront, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { readDemoRides, type DemoProfile, type DemoRide } from "@/lib/demoData";
import { supabase } from "@/lib/supabase";

const statusLabels: Record<DemoRide["status"], string> = { pending: "En attente", accepted: "Acceptée", in_progress: "En cours", completed: "Terminée", cancelled: "Annulée" };
export function AdminDashboard({ profile, onChangeProfile }: { profile: DemoProfile; onChangeProfile: () => void }) {
  const [rides, setRides] = useState<DemoRide[]>([]);
  const [error, setError] = useState("");
  async function refresh() {
    try { setRides(await readDemoRides()); setError(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Impossible de charger les courses."); }
  }
  useEffect(() => {
    void refresh();
    const channel = supabase
      .channel("demo-rides-admin")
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
  const pending = rides.filter(ride => ride.status === "pending").length;
  const assigned = rides.filter(ride => ride.status === "accepted" || ride.status === "in_progress").length;
  const money = (amount: number) => `${Number(amount).toLocaleString("fr-FR")} Ar`;
  return <div className="min-h-screen bg-slate-50 text-slate-900"><header className="flex items-center justify-between gap-3 border-b bg-white px-4 py-3 sm:px-8"><Link href="/" className="font-bold text-emerald-800">MadaMove · Admin</Link><div className="flex items-center gap-3 text-sm"><span>{profile.pseudo} · Admin</span><Button size="sm" variant="outline" onClick={onChangeProfile}>Changer</Button></div></header>
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8"><Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft className="size-4" />Accueil</Link><div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">Demandes de course</h1><p className="mt-1 text-sm text-slate-500">Données de test partagées via Supabase · mises à jour en temps réel</p></div><Button size="sm" variant="outline" onClick={() => void refresh()}><RefreshCw className="mr-2 size-4" />Actualiser</Button></div>
      <div className="mt-5 flex flex-wrap gap-3 text-sm"><span className="rounded-xl border bg-white px-4 py-3">Total : <strong>{rides.length}</strong></span><span className="rounded-xl border bg-white px-4 py-3">En attente : <strong>{pending}</strong></span><span className="rounded-xl border bg-white px-4 py-3">Acceptées : <strong>{assigned}</strong></span></div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <section className="mt-5 space-y-2">{rides.length === 0 && !error ? <p className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-slate-500">Aucune course de test.</p> : rides.map(ride => <article key={ride.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4 text-sm"><div><p className="flex items-center gap-2 font-semibold">{ride.service_type === "moto" ? <Bike className="size-4 text-emerald-700" /> : <CarFront className="size-4 text-emerald-700" />}{ride.passenger_pseudo} · {ride.pickup_address} → {ride.destination_address}</p>{ride.via_address && <p className="mt-1 text-xs text-slate-500">Étape : {ride.via_address}</p>}<p className="mt-1 text-xs text-slate-500">{new Date(ride.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}{ride.driver_pseudo ? ` · Chauffeur : ${ride.driver_pseudo}` : ""}</p></div><div className="text-right"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{statusLabels[ride.status] ?? ride.status}</span><p className="mt-2 font-semibold text-emerald-800">{money(ride.final_price ?? ride.proposed_price)}</p></div></article>)}</section>
      <p className="mt-6 text-xs leading-5 text-amber-800">Table temporaire publiquement accessible pour les essais. Toute personne peut consulter ou modifier les courses de test; n’y entrez pas de données réelles.</p>
    </main></div>;
}
