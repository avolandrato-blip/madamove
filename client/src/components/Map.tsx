import { useEffect } from "react";
import L, { type LatLngTuple } from "leaflet";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";

export type MapPosition = LatLngTuple;

interface MapViewProps {
  className?: string;
  initialCenter?: MapPosition;
  initialZoom?: number;
  pickupPosition?: MapPosition | null;
  passengerPosition?: MapPosition | null;
  driverPosition?: MapPosition | null;
  viaPosition?: MapPosition | null;
  destinationPosition?: MapPosition | null;
  routeCoordinates?: MapPosition[];
  routeColor?: string;
}

const defaultCenter: MapPosition = [-18.8792, 47.5079];
const emptyCoordinates: MapPosition[] = [];
const tileUrl = import.meta.env.VITE_OSM_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const makeIcon = (color: string, size = 18) => L.divIcon({
  className: "madamove-map-marker",
  html: `<span style="display:block;width:${size}px;height:${size}px;border:4px solid white;border-radius:50%;background:${color};box-shadow:0 1px 6px #0006"></span>`,
  iconSize: [size, size],
  iconAnchor: [size / 2, size / 2],
});
const pickupIcon = makeIcon("#047857");
const destinationIcon = makeIcon("#e11d48");
const viaIcon = makeIcon("#d97706");
const driverIcon = makeIcon("#2563eb", 20);
const passengerIcon = makeIcon("#7c3aed", 20);

function FitMapToRoute({ pickupPosition, passengerPosition, driverPosition, viaPosition, destinationPosition, routeCoordinates }: Pick<MapViewProps, "pickupPosition" | "passengerPosition" | "driverPosition" | "viaPosition" | "destinationPosition" | "routeCoordinates">) {
  const map = useMap();

  useEffect(() => {
    const coordinates = routeCoordinates?.length
      ? routeCoordinates
      : [pickupPosition, passengerPosition, viaPosition, destinationPosition, driverPosition].filter((point): point is MapPosition => Boolean(point));
    if (coordinates.length > 1) map.fitBounds(L.latLngBounds(coordinates), { padding: [28, 28], maxZoom: 15 });
    else if (coordinates.length === 1) map.setView(coordinates[0], 15);
  }, [map, pickupPosition, passengerPosition, driverPosition, viaPosition, destinationPosition, routeCoordinates]);

  return null;
}

export function MapView({ className, initialCenter = defaultCenter, initialZoom = 12, pickupPosition = null, passengerPosition = null, driverPosition = null, viaPosition = null, destinationPosition = null, routeCoordinates = emptyCoordinates, routeColor = "#047857" }: MapViewProps) {
  return (
    <MapContainer center={initialCenter} zoom={initialZoom} className={cn("h-[500px] w-full", className)} scrollWheelZoom>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Search: <a href="https://github.com/komoot/photon">Photon</a> | Routes: <a href="https://project-osrm.org/">OSRM</a>' url={tileUrl} />
      <FitMapToRoute pickupPosition={pickupPosition} passengerPosition={passengerPosition} driverPosition={driverPosition} viaPosition={viaPosition} destinationPosition={destinationPosition} routeCoordinates={routeCoordinates} />
      {pickupPosition && <Marker position={pickupPosition} icon={pickupIcon}><Popup>Point de départ</Popup></Marker>}
      {passengerPosition && <Marker position={passengerPosition} icon={passengerIcon}><Popup>Votre position</Popup></Marker>}
      {driverPosition && <Marker position={driverPosition} icon={driverIcon}><Popup>Dernière position partagée du chauffeur</Popup></Marker>}
      {viaPosition && <Marker position={viaPosition} icon={viaIcon}><Popup>Étape intermédiaire</Popup></Marker>}
      {destinationPosition && <Marker position={destinationPosition} icon={destinationIcon}><Popup>Point d’arrivée</Popup></Marker>}
      {routeCoordinates.length > 0 && <Polyline positions={routeCoordinates} pathOptions={{ color: routeColor, weight: 5, opacity: 0.9 }} />}
    </MapContainer>
  );
}
