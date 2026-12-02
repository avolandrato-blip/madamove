import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Bike, CarFront, ShieldCheck, UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { RideRequestFormMap } from "@/components/RideRequestFormMap";
import { AdminDashboard } from "@/components/AdminDashboard";
import { DriverDashboard } from "@/components/DriverDashboardDemo";
import { demoRidesChangedEvent, readDemoProfile, saveDemoProfile, type DemoProfile, type DemoRole } from "@/lib/demoData";

const roles: { value: DemoRole; label: string; description: string }[] = [
  { value: "client", label: "Client", description: "Créer une demande de trajet" },
  { value: "chauffeur", label: "Chauffeur", description: "Voir les demandes et courses" },
  { value: "admin", label: "Admin", description: "Consulter le tableau de bord" },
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
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
    <form onSubmit={submit} className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
      <div className="mb-6 flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800"><CarFront className="size-7" /></div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">MadaMove · espace de test</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Choisissez votre profil</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">Entrez un pseudo et sélectionnez le rôle à tester. Aucun compte, e-mail ou mot de passe n’est demandé.</p>
      <label htmlFor="demo-pseudo" className="mb-2 mt-7 block text-sm font-semibold">Votre pseudo</label>
      <input id="demo-pseudo" autoFocus required maxLength={32} value={pseudo} onChange={event => setPseudo(event.target.value)} placeholder="Ex. Tiana" className="h-12 w-full rounded-xl border border-slate-300 px-4 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
      <fieldset className="mt-6">
        <legend className="mb-2 text-sm font-semibold">Rôle à tester</legend>
        <div className="grid gap-2">
          {roles.map(option => <button key={option.value} type="button" onClick={() => setRole(option.value)} aria-pressed={role === option.value} className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${role === option.value ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600" : "border-slate-200 hover:border-slate-300"}`}>
            <span><span className="block font-semibold">{option.label}</span><span className="mt-0.5 block text-sm text-slate-500">{option.description}</span></span>
            <span className={`size-4 rounded-full border ${role === option.value ? "border-[5px] border-emerald-700" : "border-slate-300"}`} />
          </button>)}
        </div>
      </fieldset>
      <Button type="submit" disabled={!pseudo.trim()} className="mt-6 h-12 w-full bg-emerald-700 text-white hover:bg-emerald-800">Continuer comme {roleName[role]} <ArrowRight className="ml-2 size-4" /></Button>
      <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Mode temporaire non sécurisé : le pseudo et le rôle ne sont pas vérifiés. Les courses de test restent dans le stockage local de ce navigateur; n’utilisez pas de données personnelles.</p>
    </form>
  </main>;
}

function ProfileBar({ profile, onChange }: { profile: DemoProfile; onChange: () => void }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-8">
    <Link href="/" className="font-bold tracking-tight text-emerald-800">MadaMove</Link>
    <div className="flex items-center gap-3 text-sm"><span className="text-slate-600"><strong className="text-slate-900">{profile.pseudo}</strong> · {roleName[profile.role]}</span><Button type="button" variant="outline" size="sm" onClick={onChange}>Changer de profil</Button></div>
  </div>;
}

function UserHome({ profile, onChange }: { profile: DemoProfile; onChange: () => void }) {
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <ProfileBar profile={profile} onChange={onChange} />
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <section className="grid gap-8 lg:grid-cols-[1fr_0.85fr] lg:items-center">
        <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">Vos déplacements, simplement</p><h1 className="mt-3 max-w-xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Un trajet à Madagascar, <span className="text-emerald-700">en quelques étapes.</span></h1><p className="mt-4 max-w-xl leading-7 text-slate-600">Choisissez votre itinéraire, estimez le tarif et publiez une demande de course de test.</p><div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-600"><span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2"><CarFront className="size-4 text-emerald-700" />Voiture</span><span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2"><Bike className="size-4 text-emerald-700" />Moto</span></div></div>
        <div className="rounded-3xl bg-emerald-800 p-7 text-white sm:p-9"><UserRound className="size-7 text-emerald-200" /><h2 className="mt-5 text-2xl font-semibold">Testez les autres espaces</h2><p className="mt-2 leading-6 text-emerald-100">Changez de profil pour vérifier le tableau chauffeur ou admin. Les courses créées ici s’afficheront dans les deux espaces sur ce navigateur.</p><div className="mt-5 flex flex-wrap gap-3"><Button onClick={onChange} variant="secondary">Changer de rôle</Button><Link href="/chauffeur" className="inline-flex items-center rounded-lg border border-white/30 px-4 py-2 text-sm font-medium hover:bg-white/10">Chauffeur</Link><Link href="/admin" className="inline-flex items-center rounded-lg border border-white/30 px-4 py-2 text-sm font-medium hover:bg-white/10">Admin</Link></div></div>
      </section>
      <div className="mt-9"><RideRequestFormMap userId={profile.id} passengerPseudo={profile.pseudo} demoMode onCreated={() => undefined} /></div>
      <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-slate-500"><ShieldCheck className="mt-0.5 size-4 shrink-0" />Mode de test local uniquement : les demandes ne sont ni transmises à un service de réservation, ni partagées avec d’autres appareils.</p>
    </main>
  </div>;
}

function ChangeRoleNotice({ routeRole, onChange }: { routeRole: DemoRole; onChange: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4"><section className="max-w-md rounded-3xl border bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-bold">Espace {roleName[routeRole]}</h1><p className="mt-3 text-slate-600">Pour tester cette vue, changez votre rôle de test. Il n’y a pas de connexion ni de contrôle d’accès dans ce mode temporaire.</p><Button className="mt-6 bg-emerald-700 text-white hover:bg-emerald-800" onClick={onChange}>Choisir un pseudo et un rôle</Button><p className="mt-4"><Link href="/" className="text-sm text-emerald-700 underline">Retour à l’accueil</Link></p></section></main>;
}

export default function Home() {
  const [profile, setProfile] = useState<DemoProfile | null>(() => readDemoProfile());
  const [ready, setReady] = useState(false);
  const [pathname] = useLocation();
  useEffect(() => {
    const sync = () => setProfile(readDemoProfile());
    window.addEventListener("storage", sync);
    window.addEventListener(demoRidesChangedEvent, sync);
    setReady(true);
    return () => { window.removeEventListener("storage", sync); window.removeEventListener(demoRidesChangedEvent, sync); };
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
