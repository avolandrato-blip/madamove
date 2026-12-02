import { useEffect, useRef, useState } from "react";
import { Camera, Check, ImagePlus, RotateCcw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const vehicleCategories = [
  { value: "berline", label: "Berline", description: "Confort et trajets urbains" },
  { value: "suv", label: "SUV / 4x4", description: "Plus d’espace et routes variées" },
  { value: "van", label: "Van", description: "Groupes et bagages" },
  { value: "moto", label: "Moto", description: "Rapide et agile" },
] as const;

export type VehicleCategory = typeof vehicleCategories[number]["value"];
export type DemoVehicleProfile = {
  category: VehicleCategory;
  seats: number;
  photoDataUrl: string | null;
};

const profileKey = (driverId: string) => `madamove-vehicle-profile-${driverId}`;

export function readDemoVehicleProfile(driverId: string): DemoVehicleProfile | null {
  try {
    const raw = window.localStorage.getItem(profileKey(driverId));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<DemoVehicleProfile>;
    if (!vehicleCategories.some(option => option.value === value.category)) return null;
    if (!Number.isInteger(value.seats) || Number(value.seats) < 1 || Number(value.seats) > 12) return null;
    return { category: value.category as VehicleCategory, seats: Number(value.seats), photoDataUrl: typeof value.photoDataUrl === "string" ? value.photoDataUrl : null };
  } catch {
    return null;
  }
}

export function DemoDriverVehicleSetup({ driverId }: { driverId: string }) {
  const [category, setCategory] = useState<VehicleCategory>("berline");
  const [seats, setSeats] = useState("4");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const profile = readDemoVehicleProfile(driverId);
    if (!profile) return;
    setCategory(profile.category);
    setSeats(String(profile.seats));
    setPhotoDataUrl(profile.photoDataUrl);
  }, [driverId]);

  function choosePhoto(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
  }

  function save() {
    const normalizedSeats = Math.min(12, Math.max(1, Number(seats) || 1));
    window.localStorage.setItem(profileKey(driverId), JSON.stringify({ category, seats: normalizedSeats, photoDataUrl } satisfies DemoVehicleProfile));
    setSeats(String(normalizedSeats));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  }

  function resetPhoto() {
    setPhotoDataUrl(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <section className="royal-card rounded-3xl p-5 shadow-[0_18px_50px_-30px_rgba(92,62,12,0.45)] sm:p-6" aria-labelledby="vehicle-setup-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="royal-eyebrow">Profil chauffeur</p>
          <h2 id="vehicle-setup-title" className="mt-1 text-xl font-bold text-stone-900">Votre véhicule</h2>
          <p className="mt-1 text-sm text-stone-600">Présentez votre voiture pour recevoir les demandes adaptées.</p>
        </div>
        <div className="rounded-2xl bg-amber-100 p-3 text-amber-800"><Camera className="size-5" /></div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[180px_1fr]">
        <div>
          <input ref={inputRef} type="file" accept="image/*" className="sr-only" id="vehicle-photo" onChange={event => choosePhoto(event.target.files?.[0])} />
          <label htmlFor="vehicle-photo" className="group relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 text-center transition hover:border-amber-500 hover:bg-amber-50">
            {photoDataUrl ? <img src={photoDataUrl} alt="Aperçu du véhicule" className="h-full w-full object-cover" /> : <span className="px-4 text-sm font-medium text-amber-900"><ImagePlus className="mx-auto mb-2 size-7" />Ajouter une photo</span>}
            <span className="absolute inset-x-2 bottom-2 rounded-lg bg-stone-950/70 px-2 py-1 text-xs text-white opacity-0 transition group-hover:opacity-100">Modifier la photo</span>
          </label>
          {photoDataUrl && <button type="button" onClick={resetPhoto} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900"><RotateCcw className="size-3.5" />Retirer la photo</button>}
        </div>

        <div className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-stone-800">Type de véhicule</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {vehicleCategories.map(option => <button type="button" key={option.value} aria-pressed={category === option.value} onClick={() => setCategory(option.value)} className={`rounded-2xl border p-3 text-left transition ${category === option.value ? "border-amber-500 bg-amber-50 ring-1 ring-amber-500" : "border-stone-200 bg-white hover:border-amber-300"}`}><span className="flex items-center justify-between gap-2"><span className="font-semibold text-stone-900">{option.label}</span>{category === option.value && <Check className="size-4 text-amber-700" />}</span><span className="mt-1 block text-xs text-stone-500">{option.description}</span></button>)}
            </div>
          </div>
          <div className="max-w-xs">
            <label htmlFor="vehicle-seats" className="mb-2 flex items-center gap-2 text-sm font-semibold text-stone-800"><Users className="size-4 text-amber-700" />Nombre de sièges</label>
            <Input id="vehicle-seats" type="number" min={1} max={12} value={seats} onChange={event => setSeats(event.target.value)} className="bg-white" />
            <p className="mt-1 text-xs text-stone-500">Conducteur inclus · de 1 à 12 places.</p>
          </div>
          <Button type="button" onClick={save} className="bg-stone-900 text-amber-100 hover:bg-stone-800">{saved ? <><Check className="mr-2 size-4" />Profil enregistré</> : "Enregistrer mon véhicule"}</Button>
        </div>
      </div>
    </section>
  );
}
