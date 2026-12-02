import { supabase } from "@/lib/supabase";

export type DemoRole = "client" | "chauffeur" | "admin";
export type DemoProfile = { id: string; pseudo: string; role: DemoRole };

export type DemoRide = {
  id: string;
  passenger_id: string;
  passenger_pseudo: string;
  service_type: "car" | "moto";
  pickup_address: string;
  via_address: string | null;
  destination_address: string;
  proposed_price: number;
  final_price?: number | null;
  payment_method: "cash" | "mobile_money";
  passenger_count: number;
  luggage_count: number;
  distance_km: number;
  estimated_duration_minutes: number | null;
  pickup_latitude: number | null;
  pickup_longitude: number | null;
  via_latitude: number | null;
  via_longitude: number | null;
  destination_latitude: number | null;
  destination_longitude: number | null;
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  created_at: string;
  selected_driver_id?: string | null;
  driver_pseudo?: string | null;
};

export const demoProfileKey = "madamove-test-profile";
const testTable = "demo_ride_requests";

export function readDemoProfile(): DemoProfile | null {
  try {
    const raw = window.localStorage.getItem(demoProfileKey);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<DemoProfile>;
    if (typeof value.id !== "string" || typeof value.pseudo !== "string") return null;
    if (value.role !== "client" && value.role !== "chauffeur" && value.role !== "admin") return null;
    return { id: value.id, pseudo: value.pseudo, role: value.role };
  } catch {
    return null;
  }
}

export function saveDemoProfile(profile: DemoProfile) {
  window.localStorage.setItem(demoProfileKey, JSON.stringify(profile));
}

export async function readDemoRides(): Promise<DemoRide[]> {
  const { data, error } = await supabase
    .from(testTable)
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as DemoRide[];
}

export async function addDemoRide(ride: DemoRide): Promise<DemoRide> {
  const { data, error } = await supabase.from(testTable).insert(ride).select("*").single();
  if (error) throw new Error(error.message);
  return data as DemoRide;
}

export async function updateDemoRide(rideId: string, update: Partial<DemoRide>): Promise<DemoRide> {
  const { data, error } = await supabase.from(testTable).update(update).eq("id", rideId).select("*").single();
  if (error) throw new Error(error.message);
  return data as DemoRide;
}

export function makeDemoId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `test-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
