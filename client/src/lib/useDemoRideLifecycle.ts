import { useEffect, useRef, useState } from "react";
import { automaticStartDelaySeconds, getArrivalMatchAt, type DemoRide, updateDemoRide } from "@/lib/demoData";

export function useDemoRideLifecycle(rides: DemoRide[], refresh: () => Promise<void>) {
  const [now, setNow] = useState(() => Date.now());
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    if (!rides.some(ride => ride.status === "accepted" && getArrivalMatchAt(ride) != null)) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [rides]);

  useEffect(() => {
    const timers = rides
      .filter(ride => ride.status === "accepted")
      .map(ride => {
        const matchAt = getArrivalMatchAt(ride);
        if (matchAt == null) return null;
        const delay = Math.max(0, matchAt + automaticStartDelaySeconds * 1000 - Date.now());
        return window.setTimeout(async () => {
          try {
            await updateDemoRide(ride.id, {
              status: "in_progress",
              started_at: new Date().toISOString(),
            }, "accepted");
          } catch {
            // Another open participant may have started the same ride first.
          }
          await refreshRef.current();
        }, delay);
      })
      .filter((timer): timer is number => timer != null);
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [rides]);

  return now;
}
