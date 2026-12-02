import { useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateDemoRide, type DemoRide } from "@/lib/demoData";
import type { RideActor } from "@/components/DemoRideLifecycleControls";

const prompts: Record<RideActor, string[]> = {
  driver: ["Client ponctuel", "Communication claire", "Respectueux", "Prêt au départ"],
  passenger: ["Chauffeur ponctuel", "Conduite prudente", "Communication claire", "Véhicule propre"],
};

export function DemoRideRatingForm({ ride, actor, onSaved }: {
  ride: DemoRide;
  actor: RideActor;
  onSaved: () => Promise<void>;
}) {
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const rating = actor === "driver" ? ride.driver_rating_stars : ride.passenger_rating_stars;
  const savedTags = actor === "driver" ? ride.driver_rating_tags ?? [] : ride.passenger_rating_tags ?? [];
  const savedComment = actor === "driver" ? ride.driver_rating_comment : ride.passenger_rating_comment;
  const label = actor === "driver" ? "Noter le client" : "Noter le chauffeur";

  async function saveRating() {
    if (stars < 1 || stars > 5) {
      setError("Choisissez une note de 1 à 5 étoiles.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const update = actor === "driver"
        ? { driver_rating_stars: stars, driver_rating_tags: tags, driver_rating_comment: comment.trim() || null }
        : { passenger_rating_stars: stars, passenger_rating_tags: tags, passenger_rating_comment: comment.trim() || null };
      await updateDemoRide(ride.id, update);
      setSaved(true);
      await onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’enregistrer cette note.");
    } finally {
      setBusy(false);
    }
  }

  if (rating != null) {
    return <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
      <p className="font-semibold">Votre avis : {"★".repeat(rating)}{"☆".repeat(5 - rating)}</p>
      {savedTags.length > 0 && <p className="mt-1">{savedTags.join(" · ")}</p>}
      {savedComment && <p className="mt-1">« {savedComment} »</p>}
    </div>;
  }

  return <section className="mt-3 rounded-xl border border-slate-200 p-3" aria-label={label}>
    <h3 className="text-sm font-semibold">{label}</h3>
    <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Note sur cinq étoiles">
      {[1, 2, 3, 4, 5].map(value => <button
        key={value}
        type="button"
        role="radio"
        aria-checked={stars === value}
        aria-label={`${value} étoile${value > 1 ? "s" : ""}`}
        onClick={() => setStars(value)}
        className="rounded p-1 text-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      ><Star className={`size-6 ${value <= stars ? "fill-current" : ""}`} /></button>)}
    </div>
    <p className="mt-2 text-xs text-slate-500">Commentaires proposés (facultatifs)</p>
    <div className="mt-2 flex flex-wrap gap-2">{prompts[actor].map(tag => {
      const selected = tags.includes(tag);
      return <button key={tag} type="button" aria-pressed={selected} onClick={() => setTags(current => selected ? current.filter(value => value !== tag) : [...current, tag])}
        className={`rounded-full border px-3 py-1.5 text-xs ${selected ? "border-emerald-700 bg-emerald-50 text-emerald-900" : "border-slate-200 text-slate-600"}`}>{tag}</button>;
    })}</div>
    <label htmlFor={`review-${actor}-${ride.id}`} className="mb-1 mt-3 block text-xs font-medium">Commentaire libre (facultatif)</label>
    <textarea id={`review-${actor}-${ride.id}`} maxLength={500} rows={3} value={comment} onChange={event => setComment(event.target.value)} placeholder="Votre expérience en quelques mots…" className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    <Button size="sm" disabled={busy || saved} onClick={() => void saveRating()} className="mt-2 bg-emerald-700 text-white hover:bg-emerald-800">{busy ? "Enregistrement…" : "Envoyer mon avis"}</Button>
  </section>;
}
