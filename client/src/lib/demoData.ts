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
  driver_latitude?: number | null;
  driver_longitude?: number | null;
  driver_eta_minutes?: number | null;
  driver_arrived_at?: string | null;
  passenger_arrived_at?: string | null;
  passenger_latitude?: number | null;
  passenger_longitude?: number | null;
  started_at?: string | null;
  completed_at?: string | null;
  driver_rating_stars?: number | null;
  driver_rating_tags?: string[] | null;
  driver_rating_comment?: string | null;
  passenger_rating_stars?: number | null;
  passenger_rating_tags?: string[] | null;
  passenger_rating_comment?: string | null;
};

export const demoProfileKey = "madamove-test-profile";
export const arrivalProximityMeters = 50;
export const automaticStartDelaySeconds = 30;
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

export async function readPassengerDemoRides(passengerId: string): Promise<DemoRide[]> {
  const { data, error } = await supabase
    .from(testTable)
    .select("*")
    .eq("passenger_id", passengerId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data ?? []) as DemoRide[];
}

export function areValidCoordinates(latitude: number | null | undefined, longitude: number | null | undefined): boolean {
  return latitude != null && longitude != null
    && Number.isFinite(latitude) && Number.isFinite(longitude)
    && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

export function approximateDistanceKm(ride: DemoRide): number | null {
  const { driver_latitude: driverLat, driver_longitude: driverLon, pickup_latitude: pickupLat, pickup_longitude: pickupLon } = ride;
  if (!areValidCoordinates(driverLat, driverLon) || driverLat == null || driverLon == null
    || !areValidCoordinates(pickupLat, pickupLon) || pickupLat == null || pickupLon == null) return null;
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = radians(pickupLat - driverLat);
  const longitudeDelta = radians(pickupLon - driverLon);
  const haversine = Math.min(1, Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(driverLat)) * Math.cos(radians(pickupLat)) * Math.sin(longitudeDelta / 2) ** 2);
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(Math.max(0, 1 - haversine)));
}

export function distanceBetweenCoordinatesKm(latitudeA: number, longitudeA: number, latitudeB: number, longitudeB: number): number | null {
  if (!areValidCoordinates(latitudeA, longitudeA) || !areValidCoordinates(latitudeB, longitudeB)) return null;
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = radians(latitudeB - latitudeA);
  const longitudeDelta = radians(longitudeB - longitudeA);
  const haversine = Math.min(1, Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(latitudeA)) * Math.cos(radians(latitudeB)) * Math.sin(longitudeDelta / 2) ** 2);
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(Math.max(0, 1 - haversine)));
}

export function getArrivalMatchAt(ride: DemoRide): number | null {
  if (!ride.driver_arrived_at || !ride.passenger_arrived_at) return null;
  const driverLatitude = ride.driver_latitude;
  const driverLongitude = ride.driver_longitude;
  const passengerLatitude = ride.passenger_latitude;
  const passengerLongitude = ride.passenger_longitude;
  if (!areValidCoordinates(driverLatitude, driverLongitude) || !areValidCoordinates(passengerLatitude, passengerLongitude)
    || driverLatitude == null || driverLongitude == null || passengerLatitude == null || passengerLongitude == null) return null;
  const distanceKm = distanceBetweenCoordinatesKm(driverLatitude, driverLongitude, passengerLatitude, passengerLongitude);
  if (distanceKm == null || distanceKm * 1000 > arrivalProximityMeters) return null;
  const driverTime = Date.parse(ride.driver_arrived_at);
  const passengerTime = Date.parse(ride.passenger_arrived_at);
  if (!Number.isFinite(driverTime) || !Number.isFinite(passengerTime)) return null;
  return Math.max(driverTime, passengerTime);
}

export async function addDemoRide(ride: DemoRide): Promise<DemoRide> {
  const { data, error } = await supabase.from(testTable).insert(ride).select("*").single();
  if (error) throw new Error(error.message);
  return data as DemoRide;
}

export async function updateDemoRide(rideId: string, update: Partial<DemoRide>, expectedStatus?: DemoRide["status"]): Promise<DemoRide> {
  let query = supabase.from(testTable).update(update).eq("id", rideId);
  if (expectedStatus) query = query.eq("status", expectedStatus);
  const { data, error } = await query.select("*").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error(expectedStatus ? "Cette course n’est plus en attente; actualisez la liste." : "Course introuvable.");
  return data as DemoRide;
}

export function makeDemoId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `test-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
