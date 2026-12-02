import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, CarFront } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { RideRequestFormMap } from "@/components/RideRequestFormMap";
import { ClientRideTracker } from "@/components/ClientRideTracker";
import { AdminDashboard } from "@/components/AdminDashboard";
import { DriverDashboard } from "@/components/DriverDashboardDemo";
import { readDemoProfile, saveDemoProfile, type DemoProfile, type DemoRole } from "@/lib/demoData";

const roles: { value: DemoRole; label: string; description: string }[] = [
  { value: "client", label: "Client", description: "Créer une demande de trajet" },
  { value: "chauffeur", label: "Chauffeur", description: "Voir et accepter les demandes" },
  { value: "admin", label: "Admin", description: "Consulter les demandes" },
];
const roleName: Record<DemoRole, string> = { client: "Client", chauffeur: "Chauffeur", admin: "Admin" };

function initialRole(): DemoRole {
  if (window.location.pathname.endsWith("/admin")) return "admin";
  if (window.location.pathname.endsWith("/chauffeur")) return "chauffeur";
  return "client";
}

function ProfilePicker({ suggestedRole, onSelect }: { suggestedRole: DemoRole; onSelect: (profile: DemoProfile) => void }) {
  const [pseudo, setPseudo] = useState(() => readDemoProfile()?.pseudo ?? "");
  const [role, setRole] = useState<DemoRole>(suggestedRole);
  function submit(event: FormEvent) {
    event.preventDefault();
    const cleanPseudo = pseudo.trim();
    if (!cleanPseudo) return;
    const profile = { id: `test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, pseudo: cleanPseudo, role };
    saveDemoProfile(profile);
    onSelect(profile);
  }
  return <main className="flex min-h-screen items-center justify-center bg-[#fbf8ef] px-4 py-10">
    <form onSubmit={submit} className="royal-card w-full max-w-lg rounded-3xl p-6 shadow-[0_18px_50px_-30px_rgba(92,62,12,0.45)] sm:p-9">
      <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800"><CarFront className="size-6" /></div>
      <p className="royal-eyebrow">MadaMove · test</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Choisir un profil</h1>
      <label htmlFor="demo-pseudo" className="mb-2 mt-6 block text-sm font-semibold">Pseudo</label>
      <input id="demo-pseudo" autoFocus required maxLength={32} value={pseudo} onChange={event => setPseudo(event.target.value)} placeholder="Ex. Tiana" className="h-11 w-full rounded-xl border border-slate-300 px-4 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
      <fieldset className="mt-5"><legend className="mb-2 text-sm font-semibold">Rôle</legend><div className="grid gap-2">{roles.map(option => <button key={option.value} type="button" onClick={() => setRole(option.value)} aria-pressed={role === option.value} className={`flex items-center justify-between rounded-xl border p-3 text-left ${role === option.value ? "border-emerald-600 bg-emerald-50" : "border-slate-200"}`}><span><span className="block text-sm font-semibold">{option.label}</span><span className="text-xs text-slate-500">{option.description}</span></span><span className={`size-4 rounded-full border ${role === option.value ? "border-[5px] border-emerald-700" : "border-slate-300"}`} /></button>)}</div></fieldset>
      <Button type="submit" disabled={!pseudo.trim()} className="mt-5 h-11 w-full bg-stone-900 text-amber-100 hover:bg-stone-800">Continuer comme {roleName[role]} <ArrowRight className="ml-2 size-4" /></Button>
      <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Les courses sont partagées via une base de test publique. Pseudos et rôles ne sont pas vérifiés : ne saisissez pas de données réelles.</p>
    </form>
  </main>;
}

function ProfileBar({ profile, onChange }: { profile: DemoProfile; onChange: () => void }) {
  return <header className="flex items-center justify-between gap-3 border-b border-amber-200/70 bg-stone-950 px-4 py-3 text-amber-50 sm:px-8"><Link href="/" className="font-bold tracking-tight text-amber-200">MadaMove <span className="font-normal text-amber-100/60">royal</span></Link><div className="flex items-center gap-3 text-sm"><span><strong>{profile.pseudo}</strong> · {roleName[profile.role]}</span><Button type="button" variant="outline" size="sm" onClick={onChange} className="border-amber-300/40 bg-transparent text-amber-100 hover:bg-amber-100/10">Changer</Button></div></header>;
}

function UserHome({ profile, onChange }: { profile: DemoProfile; onChange: () => void }) {
  return <div className="min-h-screen bg-[#fbf8ef] text-stone-900"><ProfileBar profile={profile} onChange={onChange} /><main className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-9"><div className="mb-5"><p className="royal-eyebrow">Client · demande de test</p><h1 className="mt-1 text-2xl font-bold">Nouvelle course</h1></div><RideRequestFormMap userId={profile.id} passengerPseudo={profile.pseudo} demoMode onCreated={() => undefined} /><ClientRideTracker profile={profile} /><p className="mt-4 text-xs leading-5 text-stone-500">Les demandes sont enregistrées dans Supabase et visibles depuis vos autres navigateurs. Cette base est publique pour les tests : aucun renseignement personnel ou réel.</p></main></div>;
}

function ChangeRoleNotice({ routeRole, onChange }: { routeRole: DemoRole; onChange: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4"><section className="max-w-md rounded-3xl border bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-bold">Espace {roleName[routeRole]}</h1><p className="mt-3 text-slate-600">Choisissez ce rôle dans votre profil de test pour ouvrir cet espace.</p><Button className="mt-5 bg-emerald-700 text-white hover:bg-emerald-800" onClick={onChange}>Changer de profil</Button><p className="mt-4"><Link href="/" className="text-sm text-emerald-700 underline">Retour à l’accueil</Link></p></section></main>;
}

export default function Home() {
  const [profile, setProfile] = useState<DemoProfile | null>(() => readDemoProfile());
  const [ready, setReady] = useState(false);
  const [pathname] = useLocation();
  useEffect(() => {
    const sync = () => setProfile(readDemoProfile());
    window.addEventListener("storage", sync);
    setReady(true);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const currentPath = pathname.replace(/\/$/, "") || "/";
  function changeProfile() { setProfile(null); }
  if (!ready) return null;
  if (!profile) return <ProfilePicker suggestedRole={initialRole()} onSelect={setProfile} />;
  if (currentPath === "/chauffeur") return profile.role === "chauffeur" ? <DriverDashboard profile={profile} onChangeProfile={changeProfile} /> : <ChangeRoleNotice routeRole="chauffeur" onChange={changeProfile} />;
  if (currentPath === "/admin") return profile.role === "admin" ? <AdminDashboard profile={profile} onChangeProfile={changeProfile} /> : <ChangeRoleNotice routeRole="admin" onChange={changeProfile} />;
  if (profile.role === "chauffeur") return <DriverDashboard profile={profile} onChangeProfile={changeProfile} />;
  if (profile.role === "admin") return <AdminDashboard profile={profile} onChangeProfile={changeProfile} />;
  return <UserHome profile={profile} onChange={changeProfile} />;
}
