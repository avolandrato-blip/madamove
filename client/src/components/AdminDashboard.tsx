import { useEffect, useState } from "react";
import { Activity, CarFront, Clock3, LogOut, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";

type Ride = {
  id: string;
  pickup_address: string;
  destination_address: string;
  status: string;
  proposed_price: number;
  created_at: string;
};

type DashboardData = {
  rides: Ride[];
  rideCount: number;
  pendingCount: number;
  driverCount: number;
};

const statusLabels: Record<string, string> = {
  pending: "En attente",
  accepted: "Acceptée",
  in_progress: "En cours",
  completed: "Terminée",
  cancelled: "Annulée",
};
const formatPrice = (amount: number) => `${new Intl.NumberFormat("fr-FR").format(amount)} Ar`;
const formatDate = (date: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(date));

export function AdminDashboard({ email, onLogout }: { email?: string; onLogout: () => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    const [allRides, pendingRides, drivers, recentRides] = await Promise.all([
      supabase.from("ride_requests").select("id", { count: "exact", head: true }),
      supabase.from("ride_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "driver"),
      supabase.from("ride_requests").select("id, pickup_address, destination_address, status, proposed_price, created_at").order("created_at", { ascending: false }).limit(8),
    ]);
    const failed = [allRides.error, pendingRides.error, drivers.error, recentRides.error].find(Boolean);
    if (failed) {
      setError("Les données d’administration sont indisponibles. Vérifiez que la migration d’accès admin a été appliquée dans Supabase.");
      setData(null);
    } else {
      setData({
        rides: (recentRides.data ?? []) as Ride[],
        rideCount: allRides.count ?? 0,
        pendingCount: pendingRides.count ?? 0,
        driverCount: drivers.count ?? 0,
      });
    }
    setLoading(false);
  }

  useEffect(() => { void loadDashboard(); }, []);

  return <main className="min-h-screen bg-[#f6f8f7] px-4 py-8 text-slate-950 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">MadaMove · Administration</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Vue d’ensemble</h1><p className="mt-2 text-sm text-slate-500">Connecté en tant que {email || "administrateur"}</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => void loadDashboard()} disabled={loading} className="gap-2"><RefreshCw className="size-4" />Actualiser</Button><Button variant="outline" onClick={onLogout} className="gap-2"><LogOut className="size-4" />Se déconnecter</Button></div></header>
    <section className="mt-8 grid gap-4 sm:grid-cols-3" aria-label="Indicateurs de l’activité">
      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><span className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><CarFront className="size-5" /></span><p className="mt-5 text-sm text-slate-500">Courses enregistrées</p><p className="mt-1 text-3xl font-semibold">{loading ? "—" : data?.rideCount ?? "—"}</p></article>
      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><span className="grid size-11 place-items-center rounded-2xl bg-amber-50 text-amber-700"><Clock3 className="size-5" /></span><p className="mt-5 text-sm text-slate-500">En attente</p><p className="mt-1 text-3xl font-semibold">{loading ? "—" : data?.pendingCount ?? "—"}</p></article>
      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><span className="grid size-11 place-items-center rounded-2xl bg-sky-50 text-sky-700"><Users className="size-5" /></span><p className="mt-5 text-sm text-slate-500">Conducteurs inscrits</p><p className="mt-1 text-3xl font-semibold">{loading ? "—" : data?.driverCount ?? "—"}</p></article>
    </section>
    <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><div className="flex items-center gap-3"><Activity className="size-5 text-emerald-700" /><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700">Activité récente</p><h2 className="mt-1 text-xl font-semibold">Dernières demandes de course</h2></div></div>
      {error && <p role="alert" className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
      {loading ? <p className="mt-5 text-sm text-slate-500">Chargement des courses…</p> : !error && (data?.rides.length ?? 0) === 0 ? <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">Aucune course enregistrée.</p> : !error && <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400"><tr><th className="py-3 pr-4 font-medium">Itinéraire</th><th className="py-3 pr-4 font-medium">Statut</th><th className="py-3 pr-4 font-medium">Tarif proposé</th><th className="py-3 font-medium">Créée le</th></tr></thead><tbody className="divide-y divide-slate-100">{data?.rides.map(ride => <tr key={ride.id}><td className="py-4 pr-4 font-medium text-slate-800">{ride.pickup_address}<span className="px-2 text-emerald-700">→</span>{ride.destination_address}</td><td className="py-4 pr-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{statusLabels[ride.status] ?? ride.status}</span></td><td className="py-4 pr-4">{formatPrice(ride.proposed_price)}</td><td className="py-4 text-slate-500">{formatDate(ride.created_at)}</td></tr>)}</tbody></table></div>}
      <p className="mt-5 text-xs text-slate-400">Vue en lecture seule. Les coordonnées des utilisateurs ne sont pas affichées.</p>
    </section>
  </div></main>;
}
