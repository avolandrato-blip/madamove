import { useEffect, useState } from "react";
import { ArrowLeft, Bike, CarFront, ClipboardList, Clock3, RefreshCw, Users } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { demoRidesChangedEvent, readDemoRides, type DemoProfile, type DemoRide } from "@/lib/demoData";

const statusLabels: Record<DemoRide["status"], string> = { pending: "En attente", accepted: "Acceptée", in_progress: "En cours", completed: "Terminée", cancelled: "Annulée" };
export function AdminDashboard({ profile, onChangeProfile }: { profile: DemoProfile; onChangeProfile: () => void }) {
  const [rides, setRides] = useState<DemoRide[]>([]);
  const refresh = () => setRides(readDemoRides());
  useEffect(() => {
    refresh();
    window.addEventListener(demoRidesChangedEvent, refresh);
    return () => window.removeEventListener(demoRidesChangedEvent, refresh);
  }, []);
  const pending = rides.filter(ride => ride.status === "pending").length;
  const accepted = rides.filter(ride => ride.status === "accepted" || ride.status === "in_progress").length;
  const money = (amount: number) => `${amount.toLocaleString("fr-FR")} Ar`;
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-4 py-3 sm:px-8"><Link href="/" className="font-bold text-emerald-800">MadaMove · Administration</Link><div className="flex items-center gap-3 text-sm"><span>{profile.pseudo} · Admin (test)</span><Button size="sm" variant="outline" onClick={onChangeProfile}>Changer de profil</Button></div></header>
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8"><Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />Accueil</Link><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700">Mode de test local</p><h1 className="mt-2 text-3xl font-bold">Tableau admin</h1><p className="mt-2 text-slate-600">Vue de contrôle des demandes enregistrées sur cet appareil.</p></div><Button type="button" variant="outline" onClick={refresh}><RefreshCw className="mr-2 size-4" />Actualiser</Button></div>
      <div className="mt-7 grid gap-4 sm:grid-cols-3">{[{ title: "Total des demandes", value: rides.length, Icon: ClipboardList, tone: "bg-emerald-50 text-emerald-800" }, { title: "En attente", value: pending, Icon: Clock3, tone: "bg-amber-50 text-amber-800" }, { title: "Acceptées / en cours", value: accepted, Icon: Users, tone: "bg-sky-50 text-sky-800" }].map(card => <article key={card.title} className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{card.title}</span><span className={`rounded-xl p-2 ${card.tone}`}><card.Icon className="size-5" /></span></div><p className="mt-4 text-3xl font-bold">{card.value}</p></article>)}</div>
      <section className="mt-8 overflow-hidden rounded-2xl border bg-white shadow-sm"><div className="border-b px-5 py-4"><h2 className="font-bold">Demandes récentes</h2><p className="mt-1 text-sm text-slate-500">{rides.length} course{rides.length === 1 ? "" : "s"} trouvée{rides.length === 1 ? "" : "s"}</p></div>{rides.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">Aucune course. Créez une demande avec un profil Client pour l’afficher ici.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Course</th><th className="px-5 py-3">Client</th><th className="px-5 py-3">Statut</th><th className="px-5 py-3">Tarif</th><th className="px-5 py-3">Créée le</th></tr></thead><tbody className="divide-y">{rides.map(ride => <tr key={ride.id} className="align-top"><td className="px-5 py-4"><span className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-800">{ride.service_type === "moto" ? <Bike className="size-3.5" /> : <CarFront className="size-3.5" />}{ride.service_type === "moto" ? "Moto" : "Voiture"}</span><p className="max-w-md font-medium">{ride.pickup_address} → {ride.destination_address}</p>{ride.via_address && <p className="mt-1 text-xs text-slate-500">Étape : {ride.via_address}</p>}</td><td className="px-5 py-4">{ride.passenger_pseudo}</td><td className="px-5 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">{statusLabels[ride.status] ?? ride.status}</span>{ride.driver_pseudo && <p className="mt-2 text-xs text-slate-500">Chauffeur : {ride.driver_pseudo}</p>}</td><td className="px-5 py-4 font-semibold">{money(ride.final_price ?? ride.proposed_price)}</td><td className="px-5 py-4 text-slate-500">{new Date(ride.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td></tr>)}</tbody></table></div>}</section>
      <p className="mt-6 text-xs leading-5 text-amber-800">Mode de test temporaire non sécurisé : la sélection « Admin » n’est pas vérifiée. Les données restent dans ce navigateur et ne doivent pas être considérées comme des données de production.</p>
    </main>
  </div>;
}
