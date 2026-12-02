import { describe, expect, it } from "vitest";
import { getArrivalMatchAt, type DemoRide } from "@/lib/demoData";

const baseRide = {
  id: "test-ride",
  passenger_id: "test-client",
  passenger_pseudo: "Client",
  service_type: "car",
  pickup_address: "Point de départ",
  via_address: null,
  destination_address: "Destination",
  proposed_price: 10000,
  payment_method: "cash",
  passenger_count: 1,
  luggage_count: 0,
  distance_km: 1,
  estimated_duration_minutes: 5,
  pickup_latitude: 0,
  pickup_longitude: 0,
  via_latitude: null,
  via_longitude: null,
  destination_latitude: 0,
  destination_longitude: 0,
  status: "accepted",
  created_at: "2026-12-02T00:00:00.000Z",
  driver_arrived_at: "2026-12-02T10:00:00.000Z",
  passenger_arrived_at: "2026-12-02T10:00:10.000Z",
  driver_latitude: 0,
  driver_longitude: 0,
  passenger_latitude: 0.0004,
  passenger_longitude: 0,
} as DemoRide;

describe("getArrivalMatchAt", () => {
  it("returns the later arrival time when both GPS positions are within 50 m", () => {
    expect(getArrivalMatchAt(baseRide)).toBe(Date.parse("2026-12-02T10:00:10.000Z"));
  });

  it("does not match arrival positions outside the 50 m radius", () => {
    expect(getArrivalMatchAt({ ...baseRide, passenger_latitude: 0.001 })).toBeNull();
  });

  it("does not match until both participants have confirmed arrival", () => {
    expect(getArrivalMatchAt({ ...baseRide, passenger_arrived_at: null })).toBeNull();
  });
});
