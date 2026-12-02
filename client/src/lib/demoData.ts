export type DemoRole = "client" | "chauffeur" | "admin";

export type DemoProfile = {
  id: string;
  pseudo: string;
  role: DemoRole;
};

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
const demoRidesKey = "madamove-test-rides";
export const demoRidesChangedEvent = "madamove-test-rides-changed";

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

export function readDemoRides(): DemoRide[] {
  try {
    const raw = window.localStorage.getItem(demoRidesKey);
    if (!raw) return [];
    const rides = JSON.parse(raw) as unknown;
    return Array.isArray(rides) ? rides as DemoRide[] : [];
  } catch {
    return [];
  }
}

function writeDemoRides(rides: DemoRide[]) {
  window.localStorage.setItem(demoRidesKey, JSON.stringify(rides));
  window.dispatchEvent(new Event(demoRidesChangedEvent));
}

export function addDemoRide(ride: DemoRide) {
  writeDemoRides([ride, ...readDemoRides()]);
}

export function updateDemoRide(rideId: string, update: Partial<DemoRide>) {
  writeDemoRides(readDemoRides().map(ride => ride.id === rideId ? { ...ride, ...update } : ride));
}

export function makeDemoId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `test-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
