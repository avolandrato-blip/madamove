import { useEffect, useMemo, useState } from "react";
import { MapView, type MapPosition } from "@/components/Map";
import { areValidCoordinates, type DemoRide } from "@/lib/demoData";

 type OsrmResponse = {
  code: string;
  routes?: Array<{ geometry: { coordinates: [number, number][] } }>;
};

type RouteMode = "full" | "to-pickup" | "to-destination";

const routingBaseUrl = (import.meta.env.VITE_OSRM_ROUTING_BASE_URL || "https://routing.openstreetmap.de/routed-car").replace(/\/$/, "");

function point(latitude: number | null | undefined, longitude: number | null | undefined): MapPosition | null {
  return areValidCoordinates(latitude, longitude) && latitude != null && longitude != null
    ? [Number(latitude), Number(longitude)]
    : null;
}

function coordinatesForRide(ride: DemoRide, mode: RouteMode): MapPosition[] {
  const pickup = point(ride.pickup_latitude, ride.pickup_longitude);
  const via = point(ride.via_latitude, ride.via_longitude);
  const destination = point(ride.destination_latitude, ride.destination_longitude);
  const driver = point(ride.driver_latitude, ride.driver_longitude);

  if (mode === "to-pickup" && driver && pickup) return [driver, pickup];
  if (mode === "to-destination" && pickup && destination) return [pickup, ...(via ? [via] : []), destination];
  return [pickup, ...(via ? [via] : []), destination].filter((value): value is MapPosition => Boolean(value));
}

export function RideRouteMap({ ride, mode = "full", passengerPosition = null, className = "h-[280px]" }: {
  ride: DemoRide;
  mode?: RouteMode;
  passengerPosition?: MapPosition | null;
  className?: string;
}) {
  const [routeCoordinates, setRouteCoordinates] = useState<MapPosition[]>([]);
  const [loading, setLoading] = useState(false);
  const [routeError, setRouteError] = useState("");
  const routePoints = useMemo(() => coordinatesForRide(ride, mode), [ride, mode]);
  const pickup = point(ride.pickup_latitude, ride.pickup_longitude);
  const via = point(ride.via_latitude, ride.via_longitude);
  const destination = point(ride.destination_latitude, ride.destination_longitude);
  const driver = point(ride.driver_latitude, ride.driver_longitude);

  useEffect(() => {
    if (routePoints.length < 2) {
      setRouteCoordinates([]);
      setRouteError("");
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setRouteError("");
    const coordinates = routePoints.map(([latitude, longitude]) => `${longitude},${latitude}`).join(";");
    const params = new URLSearchParams({ overview: "full", geometries: "geojson", steps: "false" });
    fetch(`${routingBaseUrl}/route/v1/driving/${coordinates}?${params}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Le trajet détaillé est temporairement indisponible.");
        return await response.json() as OsrmResponse;
      })
      .then(result => {
        const coordinates = result.routes?.[0]?.geometry.coordinates;
        if (result.code !== "Ok" || !coordinates?.length) throw new Error("Impossible d’afficher le trajet détaillé.");
        setRouteCoordinates(coordinates.map(([longitude, latitude]) => [latitude, longitude] as MapPosition));
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setRouteCoordinates(routePoints);
          setRouteError(error instanceof Error ? error.message : "Trajet détaillé indisponible.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [routePoints]);

  return (
    <div className="relative">
      <MapView
        className={className}
        initialCenter={pickup ?? destination ?? driver ?? undefined}
        initialZoom={13}
        pickupPosition={pickup}
        passengerPosition={passengerPosition}
        driverPosition={driver}
        viaPosition={via}
        destinationPosition={destination}
        routeCoordinates={routeCoordinates}
        routeColor={mode === "to-pickup" ? "#2563eb" : "#b8860b"}
      />
      {(loading || routeError) && <p className="absolute bottom-2 left-2 right-2 rounded-lg bg-white/90 px-3 py-2 text-xs text-slate-600 shadow-sm">{loading ? "Calcul du trajet…" : routeError}</p>}
    </div>
  );
}
