import { useEffect, useState } from "react";
import { ArrowLeft, Bike, CarFront, MapPin, Power, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { demoRidesChangedEvent, readDemoRides, updateDemoRide, type DemoProfile, type DemoRide } from "@/lib/demoData";

export function DriverDashboard({ profile, onChangeProfile }: { profile: DemoProfile; onChangeProfile: () => void }) {
  const [available, setAvailable] = useState(() => window.localStorage.getItem(`madamove-available-${profile.id}`) === "true");
  const [rides, setRides] = useState<DemoRide[]>([]);
  const refresh = () => setRides(readDemoRides());
  useEffect(() => {
    refresh();
    window.addEventListener(demoRidesChangedEvent, refresh);
    return () => window.removeEventListener(demoRidesChangedEvent, refresh);
  }, []);
  function toggleAvailability() {
    const next = !available;
    setAvailable(next);
    window.localStorage.setItem(`madamove-available-${profile.id}`, String(next));
  }
  function acceptRide(ride: DemoRide) {
    updateDemoRide(ride.id, { status: "accepted", selected_driver_id: profile.id, driver_pseudo: profile.pseudo, final_price: ride.proposed_price });
  }
  const pending = rides.filter(ride => ride.status === "pending");
  const assigned = rides.filter(ride => ride.selected_driver_id === profile.id || ride.driver_pseudo === profile.pseudo);
  const currency = (amount: number) => `${amount.toLocaleString("fr-FR")} Ar`;
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-4 py-3 sm:px-8"><Link href="/" className="font-bold text-emerald-800">MadaMove · Chauffeur</Link><div className="flex items-center gap-3 text-sm"><span>{profile.pseudo} · Chauffeur (test)</span><Button size="sm" variant="outline" onClick={onChangeProfile}>Changer de profil</Button></div></header>
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />Accueil</Link>
      <div className="mt-5 flex flex-col justify-between gap-4 rounded-3xl bg-emerald-900 p-6 text-white sm:flex-row sm:items-center sm:p-8"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-200">Espace chauffeur · test local</p><h1 className="mt-2 text-3xl font-bold">Bonjour, {profile.pseudo}</h1><p className="mt-2 text-emerald-100">Les demandes créées par les profils client sur cet appareil apparaissent ici.</p></div><Button onClick={toggleAvailability} className={available ? "h-11 bg-white text-emerald-900 hover:bg-emerald-50" : "h-11 bg-emerald-500 text-white hover:bg-emerald-400"}><Power className="mr-2 size-4" />{available ? "Disponible · désactiver" : "Me rendre disponible"}</Button></div>
      {!available && <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Activez votre disponibilité pour accepter une demande.</p>}
      <section className="mt-8"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-xl font-bold">Demandes de course</h2><p className="mt-1 text-sm text-slate-500">{pending.length} demande{pending.length === 1 ? "" : "s"} en attente</p></div><Button type="button" variant="outline" size="sm" onClick={refresh}><RefreshCw className="mr-2 size-4" />Actualiser</Button></div>
        {pending.length === 0 ? <div className="rounded-2xl border border-dashed bg-white p-8 text-center text-sm text-slate-500">Aucune demande pour le moment. Créez-en une depuis le profil Client.</div> : <div className="grid gap-4 md:grid-cols-2">{pending.map(ride => <article key={ride.id} className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{ride.service_type === "moto" ? <Bike className="size-4" /> : <CarFront className="size-4" />}{ride.service_type === "moto" ? "Moto" : "Voiture"}</span><strong className="text-emerald-800">{currency(ride.proposed_price)}</strong></div><div className="mt-4 space-y-3 text-sm"><p><span className="block text-xs text-slate-500">Départ</span><span className="inline-flex items-start gap-2 font-medium"><MapPin className="mt-0.5 size-4 shrink-0 text-emerald-700" />{ride.pickup_address}</span></p>{ride.via_address && <p><span className="block text-xs text-slate-500">Étape</span>{ride.via_address}</p>}<p><span className="block text-xs text-slate-500">Arrivée</span>{ride.destination_address}</p><p className="text-xs text-slate-500">Client : {ride.passenger_pseudo} · {ride.passenger_count} passager(s) · {ride.luggage_count} bagage(s)</p></div><Button disabled={!available} onClick={() => acceptRide(ride)} className="mt-5 w-full bg-emerald-700 text-white hover:bg-emerald-800">{available ? "Accepter cette course" : "Activez la disponibilité"}</Button></article>)}</div>}
      </section>
      <section className="mt-9"><h2 className="text-xl font-bold">Mes courses acceptées</h2><div className="mt-4 grid gap-3">{assigned.length === 0 ? <p className="rounded-2xl border bg-white p-5 text-sm text-slate-500">Aucune course acceptée pour ce profil.</p> : assigned.map(ride => <article key={ride.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white p-5"><div><p className="font-semibold">{ride.pickup_address} → {ride.destination_address}</p><p className="mt-1 text-sm text-slate-500">Client : {ride.passenger_pseudo} · {ride.status === "accepted" ? "Acceptée" : ride.status}</p></div><strong className="text-emerald-800">{currency(ride.final_price ?? ride.proposed_price)}</strong></article>)}</div></section>
      <p className="mt-8 text-xs leading-5 text-slate-500">Les courses et la disponibilité sont conservées uniquement dans le stockage local de ce navigateur. Ce tableau ne constitue pas un compte chauffeur sécurisé.</p>
    </main>
  </div>;
}
